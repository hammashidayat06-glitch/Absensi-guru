import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import {
  getCurrentSessionContext,
  revokeOtherUserSessions,
} from "@/lib/auth/session";
import { changePasswordSchema } from "@/lib/validation/auth";

export async function POST(request: Request) {
  const context = await getCurrentSessionContext();
  if (!context) {
    return NextResponse.json(
      { error: "Sesi tidak valid atau telah berakhir." },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  const parsed = changePasswordSchema.safeParse(body);
  if (!parsed.success) {
    const firstError =
      parsed.error.issues[0]?.message ?? "Data ganti kata sandi tidak valid.";
    return NextResponse.json({ error: firstError }, { status: 400 });
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: context.user.id },
    select: { id: true, passwordHash: true, isActive: true },
  });

  if (!dbUser || !dbUser.isActive) {
    return NextResponse.json(
      { error: "Akun tidak ditemukan atau sudah dinonaktifkan." },
      { status: 403 }
    );
  }

  const isCurrentValid = await verifyPassword(
    parsed.data.currentPassword,
    dbUser.passwordHash
  );
  if (!isCurrentValid) {
    return NextResponse.json(
      { error: "Kata sandi saat ini salah." },
      { status: 400 }
    );
  }

  const newPasswordHash = await hashPassword(parsed.data.newPassword);
  const now = new Date();

  await prisma.user.update({
    where: { id: dbUser.id },
    data: {
      passwordHash: newPasswordHash,
      passwordChangedAt: now,
      mustChangePassword: false,
    },
  });

  const revokedCount = await revokeOtherUserSessions(
    dbUser.id,
    context.tokenHash
  );

  return NextResponse.json({
    message: "Kata sandi berhasil diperbarui.",
    revokedOtherSessions: revokedCount,
  });
}
