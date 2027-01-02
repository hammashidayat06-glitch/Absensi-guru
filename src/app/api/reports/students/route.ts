import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRoles } from "@/lib/auth/api-guards";
import { hasRole } from "@/lib/auth/rbac";
import {
  getLocalDateString,
  getLocalMonthString,
  getLocalTimeString,
  getMonthDateRange,
} from "@/lib/date";

export async function GET(request: Request) {
  const auth = await requireApiRoles([
    "ADMIN",
    "KEPALA_SEKOLAH",
    "WALI_KELAS",
  ]);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("mode") === "monthly" ? "monthly" : "daily";
  const dateParam =
    searchParams.get("date") ||
    (mode === "monthly" ? getLocalMonthString() : getLocalDateString());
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
    include: {
      classroom: { select: { id: true, name: true } },
      studentAttendances: {
        where:
          mode === "daily"
            ? { date: dateParam }
            : (() => {
                const { startDate, endDate } = getMonthDateRange(dateParam);
                return { date: { gte: startDate, lte: endDate } };
              })(),
      },
    },
  });

  const rows = students.map((student) => {
    const counts = { hadir: 0, terlambat: 0, izin: 0, sakit: 0, alpa: 0 };
    for (const a of student.studentAttendances) {
      if (a.status === "HADIR") counts.hadir += 1;
      else if (a.status === "TERLAMBAT") counts.terlambat += 1;
      else if (a.status === "IZIN") counts.izin += 1;
      else if (a.status === "SAKIT") counts.sakit += 1;
      else if (a.status === "ALPA") counts.alpa += 1;
    }
    const dailyRecord = mode === "daily" ? student.studentAttendances[0] : null;
    return {
      studentId: student.id,
      nis: student.nis,
      fullName: student.fullName,
      className: student.classroom.name,
      ...counts,
      status: dailyRecord?.status ?? undefined,
      checkInTime: dailyRecord?.checkInAt
        ? getLocalTimeString(dailyRecord.checkInAt)
        : undefined,
    };
  });

  return NextResponse.json({ mode, date: dateParam, rows });
}
