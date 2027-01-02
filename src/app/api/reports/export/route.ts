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
import {
  generateStudentReportExcel,
  generateTeacherReportExcel,
} from "@/lib/excel/reports";

export async function GET(request: Request) {
  const auth = await requireApiRoles([
    "ADMIN",
    "KEPALA_SEKOLAH",
    "WALI_KELAS",
  ]);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") === "teachers" ? "teachers" : "students";
  const mode = searchParams.get("mode") === "monthly" ? "monthly" : "daily";
  const dateParam =
    searchParams.get("date") ||
    (mode === "monthly" ? getLocalMonthString() : getLocalDateString());
  const classroomId = searchParams.get("classroomId") || undefined;

  const canViewAll =
    hasRole(auth.user.roles, "ADMIN") ||
    hasRole(auth.user.roles, "KEPALA_SEKOLAH");

  if (type === "teachers") {
    if (!canViewAll) {
      return NextResponse.json(
        { error: "Anda tidak memiliki hak akses laporan guru." },
        { status: 403 }
      );
    }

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

    const rows = teachers.map((t) => {
      const counts = { hadir: 0, terlambat: 0, izin: 0, sakit: 0 };
      for (const a of t.teacherAttendances) {
        if (a.status === "HADIR") counts.hadir += 1;
        else if (a.status === "TERLAMBAT") counts.terlambat += 1;
        else if (a.status === "IZIN") counts.izin += 1;
        else if (a.status === "SAKIT") counts.sakit += 1;
      }
      const daily = mode === "daily" ? t.teacherAttendances[0] : null;
      return {
        username: t.username,
        fullName: t.fullName,
        ...counts,
        status: daily?.status,
        checkInTime: daily?.checkInAt ? getLocalTimeString(daily.checkInAt) : undefined,
        checkOutTime: daily?.checkOutAt ? getLocalTimeString(daily.checkOutAt) : undefined,
      };
    });

    const buffer = await generateTeacherReportExcel({
      title: `Rekap Kehadiran Guru (${mode === "daily" ? "Harian" : "Bulanan"} - ${dateParam})`,
      mode,
      rows,
    });

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="rekap-guru-${dateParam}.xlsx"`,
      },
    });
  }

  const students = await prisma.student.findMany({
    where: {
      isActive: true,
      ...(classroomId ? { classroomId } : {}),
      ...(canViewAll ? {} : { classroom: { homeroomTeacherId: auth.user.id } }),
    },
    orderBy: [{ classroom: { name: "asc" } }, { fullName: "asc" }],
    include: {
      classroom: { select: { name: true } },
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

  const rows = students.map((s) => {
    const counts = { hadir: 0, terlambat: 0, izin: 0, sakit: 0, alpa: 0 };
    for (const a of s.studentAttendances) {
      if (a.status === "HADIR") counts.hadir += 1;
      else if (a.status === "TERLAMBAT") counts.terlambat += 1;
      else if (a.status === "IZIN") counts.izin += 1;
      else if (a.status === "SAKIT") counts.sakit += 1;
      else if (a.status === "ALPA") counts.alpa += 1;
    }
    const daily = mode === "daily" ? s.studentAttendances[0] : null;
    return {
      nis: s.nis,
      fullName: s.fullName,
      className: s.classroom.name,
      ...counts,
      status: daily?.status,
      checkInTime: daily?.checkInAt ? getLocalTimeString(daily.checkInAt) : undefined,
    };
  });

  const buffer = await generateStudentReportExcel({
    title: `Rekap Kehadiran Siswa (${mode === "daily" ? "Harian" : "Bulanan"} - ${dateParam})`,
    mode,
    rows,
  });

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="rekap-siswa-${dateParam}.xlsx"`,
    },
  });
}
