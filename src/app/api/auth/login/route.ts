import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/auth/password";
import { loginRateLimiter } from "@/lib/auth/rate-limit";
import { createSession, extractClientIp } from "@/lib/auth/session";
import { loginSchema } from "@/lib/validation/auth";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    const firstError =
      parsed.error.issues[0]?.message ?? "Data login tidak valid.";
    return NextResponse.json({ error: firstError }, { status: 400 });
  }

  const { identifier, password } = parsed.data;
  const ip = extractClientIp(request);

  const limitCheck = loginRateLimiter.check(ip, identifier);
  if (!limitCheck.allowed) {
    return NextResponse.json(
      {
        error: `Terlalu banyak percobaan login gagal. Coba lagi dalam ${Math.ceil(
          limitCheck.retryAfterSeconds / 60
        )} menit.`,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(limitCheck.retryAfterSeconds),
        },
      }
    );
  }

  const user = await prisma.user.findFirst({
    where: {
      OR: [
        { username: { equals: identifier, mode: "insensitive" } },
        { email: { equals: identifier, mode: "insensitive" } },
      ],
    },
    include: {
      roles: true,
    },
  });

  if (!user) {
    loginRateLimiter.recordFailure(ip, identifier);
    return NextResponse.json(
      { error: "Username/email atau kata sandi salah." },
      { status: 401 }
    );
  }

  const passwordValid = await verifyPassword(password, user.passwordHash);
  if (!passwordValid) {
    loginRateLimiter.recordFailure(ip, identifier);
    return NextResponse.json(
      { error: "Username/email atau kata sandi salah." },
      { status: 401 }
    );
  }

  if (!user.isActive) {
    return NextResponse.json(
      {
        error:
          "Akun Anda dinonaktifkan. Silakan hubungi Admin TU/operator sekolah.",
      },
      { status: 403 }
    );
  }

  loginRateLimiter.reset(ip, identifier);

  await createSession(user.id, {
    ipAddress: ip,
    userAgent: request.headers.get("user-agent"),
  });

  const now = new Date();
  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: now },
  });

  return NextResponse.json({
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      fullName: user.fullName,
      isActive: user.isActive,
      mustChangePassword: user.mustChangePassword,
      passwordChangedAt: user.passwordChangedAt?.toISOString() ?? null,
      lastLoginAt: now.toISOString(),
      roles: user.roles.map((r) => r.role),
    },
  });
}
