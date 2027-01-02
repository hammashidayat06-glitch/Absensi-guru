import { NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiRoles } from "@/lib/auth/api-guards";
import { hashPassword } from "@/lib/auth/password";
import { revokeAllUserSessions } from "@/lib/auth/session";
import { updateTeacherSchema } from "@/lib/validation/domain";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRoles(["ADMIN"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = updateTeacherSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data pembaruan tidak valid." },
      { status: 400 }
    );
  }

  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Akun tidak ditemukan." }, { status: 404 });
  }

  if (parsed.data.email && parsed.data.email !== existing.email) {
    const emailTaken = await prisma.user.findFirst({
      where: { email: parsed.data.email, NOT: { id } },
    });
    if (emailTaken) {
      return NextResponse.json(
        { error: "Email sudah digunakan akun lain." },
        { status: 409 }
      );
    }
  }

  const updateData: {
    fullName?: string;
    email?: string | null;
    isActive?: boolean;
    passwordHash?: string;
    passwordChangedAt?: Date;
  } = {};

  if (parsed.data.fullName !== undefined) updateData.fullName = parsed.data.fullName;
  if (parsed.data.email !== undefined) updateData.email = parsed.data.email;
  if (parsed.data.isActive !== undefined) updateData.isActive = parsed.data.isActive;
  if (parsed.data.resetPassword) {
    updateData.passwordHash = await hashPassword(parsed.data.resetPassword);
    updateData.passwordChangedAt = new Date();
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (parsed.data.roles) {
      await tx.userRole.deleteMany({ where: { userId: id } });
      await tx.userRole.createMany({
        data: parsed.data.roles.map((role) => ({
          userId: id,
          role: role as Role,
        })),
      });
    }

    return tx.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        username: true,
        email: true,
        fullName: true,
        isActive: true,
        lastLoginAt: true,
        roles: { select: { role: true } },
      },
    });
  });

  // Immediately revoke sessions if deactivated or password was reset by admin
  if (parsed.data.isActive === false || parsed.data.resetPassword) {
    await revokeAllUserSessions(id);
  }

  return NextResponse.json({
    teacher: {
      ...updated,
      roles: updated.roles.map((r) => r.role),
    },
  });
}
