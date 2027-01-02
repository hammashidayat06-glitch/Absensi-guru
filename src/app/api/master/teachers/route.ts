import { NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiRoles } from "@/lib/auth/api-guards";
import { hashPassword } from "@/lib/auth/password";
import { createTeacherSchema } from "@/lib/validation/domain";

export async function GET() {
  const auth = await requireApiRoles(["ADMIN"]);
  if (auth.error) return auth.error;

  const users = await prisma.user.findMany({
    orderBy: [{ isActive: "desc" }, { fullName: "asc" }],
    select: {
      id: true,
      username: true,
      email: true,
      fullName: true,
      isActive: true,
      lastLoginAt: true,
      createdAt: true,
      roles: { select: { role: true } },
    },
  });

  return NextResponse.json({
    teachers: users.map((u) => ({
      ...u,
      roles: u.roles.map((r) => r.role),
    })),
  });
}

export async function POST(request: Request) {
  const auth = await requireApiRoles(["ADMIN"]);
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = createTeacherSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data akun tidak valid." },
      { status: 400 }
    );
  }

  const existing = await prisma.user.findFirst({
    where: {
      OR: [
        { username: parsed.data.username },
        ...(parsed.data.email ? [{ email: parsed.data.email }] : []),
      ],
    },
  });

  if (existing) {
    return NextResponse.json(
      { error: "Username atau email sudah digunakan." },
      { status: 409 }
    );
  }

  const passwordHash = await hashPassword(parsed.data.password);

  const user = await prisma.user.create({
    data: {
      username: parsed.data.username,
      email: parsed.data.email,
      fullName: parsed.data.fullName,
      passwordHash,
      isActive: true,
      roles: {
        create: parsed.data.roles.map((role) => ({ role: role as Role })),
      },
    },
    select: {
      id: true,
      username: true,
      email: true,
      fullName: true,
      isActive: true,
      createdAt: true,
      roles: { select: { role: true } },
    },
  });

  return NextResponse.json(
    {
      teacher: {
        ...user,
        roles: user.roles.map((r) => r.role),
      },
    },
    { status: 201 }
  );
}
