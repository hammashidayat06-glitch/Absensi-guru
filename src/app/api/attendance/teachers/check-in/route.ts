import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRoles } from "@/lib/auth/api-guards";
import { recordAttendanceAudit } from "@/lib/audit";
import {
  determineArrivalStatus,
  getLocalDateString,
  getLocalTimeString,
} from "@/lib/date";

export async function POST() {
  const auth = await requireApiRoles(["GURU"]);
  if (auth.error) return auth.error;

  const now = new Date();
  const date = getLocalDateString(now);
  const timeHHmm = getLocalTimeString(now);

  const existing = await prisma.teacherAttendance.findUnique({
    where: { userId_date: { userId: auth.user.id, date } },
  });

  if (existing) {
    return NextResponse.json(
      {
        error: "Anda sudah memiliki catatan kehadiran hari ini.",
        record: existing,
      },
      { status: 409 }
    );
  }

  const settings = await prisma.schoolSettings.findUnique({
    where: { id: "default" },
  });
  const lateThreshold = settings?.lateThresholdTime ?? "07:15";
  const status = determineArrivalStatus(timeHHmm, lateThreshold);

  const record = await prisma.teacherAttendance.create({
    data: {
      userId: auth.user.id,
      date,
      status,
      checkInAt: now,
    },
  });

  await recordAttendanceAudit({
    entityType: "TEACHER",
    entityId: record.id,
    action: "CREATE",
    newData: { date, status, checkInAt: now.toISOString() },
    changedById: auth.user.id,
  });

  return NextResponse.json({ record }, { status: 201 });
}
