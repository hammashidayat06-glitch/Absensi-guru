import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRoles } from "@/lib/auth/api-guards";
import { recordAttendanceAudit } from "@/lib/audit";
import {
  determineArrivalStatus,
  getLocalDateString,
  getLocalTimeString,
} from "@/lib/date";
import { qrScanSchema } from "@/lib/validation/domain";
import { dispatchStudentArrivalWhatsApp } from "@/lib/whatsapp/service";

export async function POST(request: Request) {
  const auth = await requireApiRoles(["PETUGAS_PIKET", "ADMIN"]);
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = qrScanSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Kode QR tidak valid." },
      { status: 400 }
    );
  }

  const code = parsed.data.code.trim();
  const student = await prisma.student.findFirst({
    where: {
      isActive: true,
      OR: [{ qrToken: code }, { nis: code }],
    },
    include: { classroom: true },
  });

  if (!student) {
    return NextResponse.json(
      { error: "Kartu QR tidak dikenali atau siswa sudah dinonaktifkan." },
      { status: 404 }
    );
  }

  const now = new Date();
  const date = getLocalDateString(now);
  const timeHHmm = getLocalTimeString(now);

  // PRD Rule: One attendance record per student per day; second scan MUST NOT send WA again.
  const existing = await prisma.studentAttendance.findUnique({
    where: { studentId_date: { studentId: student.id, date } },
  });

  if (existing) {
    return NextResponse.json({
      duplicate: true,
      message: `${student.fullName} (${student.classroom.name}) sudah tercatat ${existing.status} hari ini. Pesan WA tidak dikirim ulang.`,
      student: {
        id: student.id,
        nis: student.nis,
        fullName: student.fullName,
        className: student.classroom.name,
      },
      attendance: {
        id: existing.id,
        status: existing.status,
        checkInTime: existing.checkInAt
          ? getLocalTimeString(existing.checkInAt)
          : null,
      },
      whatsappStatus: null,
    });
  }

  const settings = await prisma.schoolSettings.findUnique({
    where: { id: "default" },
  });
  const lateThreshold = settings?.lateThresholdTime ?? "07:15";
  const status = determineArrivalStatus(timeHHmm, lateThreshold);

  const created = await prisma.studentAttendance.create({
    data: {
      studentId: student.id,
      classroomId: student.classroomId,
      date,
      status,
      checkInAt: now,
      source: "QR",
      recordedById: auth.user.id,
    },
  });

  await recordAttendanceAudit({
    entityType: "STUDENT",
    entityId: created.id,
    action: "CREATE",
    newData: {
      date,
      status,
      source: "QR",
      checkInAt: now.toISOString(),
    },
    changedById: auth.user.id,
  });

  // Never fails the attendance response even if WA fails.
  const waLog = await dispatchStudentArrivalWhatsApp({
    studentAttendanceId: created.id,
    studentId: student.id,
    studentName: student.fullName,
    className: student.classroom.name,
    parentPhone: student.parentPhone,
    parentConsent: student.parentConsent,
    checkInAt: now,
  });

  // Privacy: never expose raw parentPhone to PETUGAS_PIKET
  return NextResponse.json(
    {
      duplicate: false,
      message: `${student.fullName} (${student.classroom.name}) tercatat ${status} pukul ${timeHHmm}.`,
      student: {
        id: student.id,
        nis: student.nis,
        fullName: student.fullName,
        className: student.classroom.name,
      },
      attendance: {
        id: created.id,
        status: created.status,
        checkInTime: timeHHmm,
      },
      whatsappStatus: waLog.status,
    },
    { status: 201 }
  );
}
