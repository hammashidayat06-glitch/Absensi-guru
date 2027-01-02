import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRoles } from "@/lib/auth/api-guards";
import {
  getLocalDateString,
  getLocalMonthString,
  getLocalTimeString,
  getMonthDateRange,
} from "@/lib/date";

export async function GET(request: Request) {
  const auth = await requireApiRoles(["ADMIN", "KEPALA_SEKOLAH"]);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("mode") === "monthly" ? "monthly" : "daily";
  const dateParam =
    searchParams.get("date") ||
    (mode === "monthly" ? getLocalMonthString() : getLocalDateString());

  const teachers = await prisma.user.findMany({
    where: {
      isActive: true,
      roles: { some: { role: "GURU" } },
    },
    orderBy: { fullName: "asc" },
    include: {
      teacherAttendances: {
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

  const rows = teachers.map((teacher) => {
    const counts = { hadir: 0, terlambat: 0, izin: 0, sakit: 0 };
    for (const a of teacher.teacherAttendances) {
      if (a.status === "HADIR") counts.hadir += 1;
      else if (a.status === "TERLAMBAT") counts.terlambat += 1;
      else if (a.status === "IZIN") counts.izin += 1;
      else if (a.status === "SAKIT") counts.sakit += 1;
    }
    const dailyRecord = mode === "daily" ? teacher.teacherAttendances[0] : null;
    return {
      userId: teacher.id,
      username: teacher.username,
      fullName: teacher.fullName,
      ...counts,
      status: dailyRecord?.status ?? undefined,
      checkInTime: dailyRecord?.checkInAt
        ? getLocalTimeString(dailyRecord.checkInAt)
        : undefined,
      checkOutTime: dailyRecord?.checkOutAt
        ? getLocalTimeString(dailyRecord.checkOutAt)
        : undefined,
    };
  });

  return NextResponse.json({ mode, date: dateParam, rows });
}
