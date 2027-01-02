import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRoles } from "@/lib/auth/api-guards";
import { hasRole } from "@/lib/auth/rbac";
import { getLocalDateString } from "@/lib/date";

export async function GET(request: Request) {
  const auth = await requireApiRoles(["ADMIN", "GURU", "KEPALA_SEKOLAH"]);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date") || getLocalDateString();
  const canViewAll =
    hasRole(auth.user.roles, "ADMIN") ||
    hasRole(auth.user.roles, "KEPALA_SEKOLAH");

  const records = await prisma.teacherAttendance.findMany({
    where: {
      date,
      ...(canViewAll ? {} : { userId: auth.user.id }),
    },
    orderBy: [{ checkInAt: "asc" }, { user: { fullName: "asc" } }],
    include: {
      user: { select: { id: true, fullName: true, username: true } },
    },
  });

  const auditLogs = canViewAll
    ? await prisma.attendanceAuditLog.findMany({
        where: {
          entityType: "TEACHER",
          entityId: { in: records.map((r) => r.id) },
        },
        orderBy: { changedAt: "desc" },
        include: {
          changedBy: { select: { fullName: true, username: true } },
        },
      })
    : [];

  return NextResponse.json({ date, records, auditLogs });
}
