import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRoles } from "@/lib/auth/api-guards";
import { hasRole } from "@/lib/auth/rbac";
import { recordAttendanceAudit } from "@/lib/audit";
import { studentManualAttendanceSchema } from "@/lib/validation/domain";
import { dispatchStudentArrivalWhatsApp } from "@/lib/whatsapp/service";

export async function POST(request: Request) {
  const auth = await requireApiRoles(["ADMIN", "WALI_KELAS"]);
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = studentManualAttendanceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data absensi tidak valid." },
      { status: 400 }
    );
  }

  const student = await prisma.student.findUnique({
    where: { id: parsed.data.studentId },
    include: { classroom: true },
  });

  if (!student || !student.isActive) {
    return NextResponse.json(
      { error: "Siswa tidak ditemukan atau sudah dinonaktifkan." },
      { status: 404 }
    );
  }

  const isAdmin = hasRole(auth.user.roles, "ADMIN");
  if (!isAdmin && student.classroom.homeroomTeacherId !== auth.user.id) {
    return NextResponse.json(
      { error: "Anda hanya dapat mencatat kehadiran siswa di kelas Anda." },
      { status: 403 }
    );
  }

  const existing = await prisma.studentAttendance.findUnique({
    where: {
      studentId_date: {
        studentId: student.id,
        date: parsed.data.date,
      },
    },
  });

  const now = new Date();
  const isPresent =
    parsed.data.status === "HADIR" || parsed.data.status === "TERLAMBAT";

  if (existing) {
    const updated = await prisma.studentAttendance.update({
      where: { id: existing.id },
      data: {
        status: parsed.data.status,
        note: parsed.data.note ?? existing.note,
        checkInAt: isPresent ? (existing.checkInAt ?? now) : existing.checkInAt,
        recordedById: auth.user.id,
      },
    });

    await recordAttendanceAudit({
      entityType: "STUDENT",
      entityId: updated.id,
      action: "CORRECT",
      previousData: { status: existing.status, note: existing.note },
      newData: { status: updated.status, note: updated.note },
      reason: parsed.data.reason ?? "Koreksi input manual wali kelas/admin",
      changedById: auth.user.id,
    });

    return NextResponse.json({ record: updated, created: false });
  }

  const created = await prisma.studentAttendance.create({
    data: {
      studentId: student.id,
      classroomId: student.classroomId,
      date: parsed.data.date,
      status: parsed.data.status,
      checkInAt: isPresent ? now : null,
      source: "MANUAL",
      recordedById: auth.user.id,
      note: parsed.data.note ?? null,
    },
  });

  await recordAttendanceAudit({
    entityType: "STUDENT",
    entityId: created.id,
    action: "CREATE",
    newData: {
      date: created.date,
      status: created.status,
      source: "MANUAL",
      note: created.note,
    },
    changedById: auth.user.id,
  });

  let whatsappStatus: string | null = null;
  if (isPresent) {
    const waLog = await dispatchStudentArrivalWhatsApp({
      studentAttendanceId: created.id,
      studentId: student.id,
      studentName: student.fullName,
      className: student.classroom.name,
      parentPhone: student.parentPhone,
      parentConsent: student.parentConsent,
      checkInAt: created.checkInAt ?? now,
    });
    whatsappStatus = waLog.status;
  }

  return NextResponse.json(
    { record: created, created: true, whatsappStatus },
    { status: 201 }
  );
}
