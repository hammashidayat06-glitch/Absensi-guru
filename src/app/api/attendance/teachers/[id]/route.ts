import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRoles } from "@/lib/auth/api-guards";
import { recordAttendanceAudit } from "@/lib/audit";
import { teacherCorrectionSchema } from "@/lib/validation/domain";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRoles(["ADMIN"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = teacherCorrectionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data koreksi tidak valid." },
      { status: 400 }
    );
  }

  const existing = await prisma.teacherAttendance.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json(
      { error: "Catatan kehadiran guru tidak ditemukan." },
      { status: 404 }
    );
  }

  const updated = await prisma.teacherAttendance.update({
    where: { id },
    data: {
      status: parsed.data.status,
      note: parsed.data.note ?? existing.note,
    },
  });

  await recordAttendanceAudit({
    entityType: "TEACHER",
    entityId: updated.id,
    action: "CORRECT",
    previousData: {
      status: existing.status,
      note: existing.note,
    },
    newData: {
      status: updated.status,
      note: updated.note,
    },
    reason: parsed.data.reason,
    changedById: auth.user.id,
  });

  return NextResponse.json({ record: updated });
}
