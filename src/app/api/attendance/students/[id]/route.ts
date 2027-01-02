import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRoles } from "@/lib/auth/api-guards";
import { hasRole } from "@/lib/auth/rbac";
import { recordAttendanceAudit } from "@/lib/audit";
import { studentCorrectionSchema } from "@/lib/validation/domain";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRoles(["ADMIN", "WALI_KELAS"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = studentCorrectionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data koreksi tidak valid." },
      { status: 400 }
    );
  }

  const existing = await prisma.studentAttendance.findUnique({
    where: { id },
    include: { classroom: true },
  });

  if (!existing) {
    return NextResponse.json(
      { error: "Catatan kehadiran siswa tidak ditemukan." },
      { status: 404 }
    );
  }

  const isAdmin = hasRole(auth.user.roles, "ADMIN");
  if (!isAdmin && existing.classroom.homeroomTeacherId !== auth.user.id) {
    return NextResponse.json(
      { error: "Anda hanya dapat mengoreksi kehadiran kelas Anda." },
      { status: 403 }
    );
  }

  const updated = await prisma.studentAttendance.update({
    where: { id },
    data: {
      status: parsed.data.status,
      note: parsed.data.note ?? existing.note,
      recordedById: auth.user.id,
    },
  });

  await recordAttendanceAudit({
    entityType: "STUDENT",
    entityId: updated.id,
    action: "CORRECT",
    previousData: { status: existing.status, note: existing.note },
    newData: { status: updated.status, note: updated.note },
    reason: parsed.data.reason,
    changedById: auth.user.id,
  });

  return NextResponse.json({ record: updated });
}
