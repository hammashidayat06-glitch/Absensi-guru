import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRoles } from "@/lib/auth/api-guards";
import { hasRole } from "@/lib/auth/rbac";
import { getLocalDateString } from "@/lib/date";

export async function GET(request: Request) {
  const auth = await requireApiRoles([
    "ADMIN",
    "WALI_KELAS",
    "KEPALA_SEKOLAH",
  ]);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date") || getLocalDateString();
  const classroomId = searchParams.get("classroomId") || undefined;

  const canViewAll =
    hasRole(auth.user.roles, "ADMIN") ||
    hasRole(auth.user.roles, "KEPALA_SEKOLAH");

  const students = await prisma.student.findMany({
    where: {
      isActive: true,
      ...(classroomId ? { classroomId } : {}),
      ...(canViewAll ? {} : { classroom: { homeroomTeacherId: auth.user.id } }),
    },
    orderBy: [{ classroom: { name: "asc" } }, { fullName: "asc" }],
    select: {
      id: true,
      nis: true,
      fullName: true,
      classroomId: true,
      parentConsent: true,
      classroom: { select: { id: true, name: true } },
      studentAttendances: {
        where: { date },
        include: {
          recordedBy: { select: { fullName: true } },
          whatsappLogs: {
            orderBy: { createdAt: "desc" },
            take: 1,
            select: { status: true, sentAt: true, errorMessage: true },
          },
        },
      },
    },
  });

  const rows = students.map((student) => {
    const attendance = student.studentAttendances[0] ?? null;
    return {
      studentId: student.id,
      nis: student.nis,
      fullName: student.fullName,
      classroom: student.classroom,
      parentConsent: student.parentConsent,
      attendance: attendance
        ? {
            id: attendance.id,
            status: attendance.status,
            checkInAt: attendance.checkInAt?.toISOString() ?? null,
            source: attendance.source,
            note: attendance.note,
            recordedBy: attendance.recordedBy?.fullName ?? null,
            whatsappStatus: attendance.whatsappLogs[0]?.status ?? null,
          }
        : null,
    };
  });

  return NextResponse.json({ date, rows });
}
