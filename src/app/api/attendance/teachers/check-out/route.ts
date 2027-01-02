import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRoles } from "@/lib/auth/api-guards";
import { recordAttendanceAudit } from "@/lib/audit";
import { getLocalDateString } from "@/lib/date";

export async function POST() {
  const auth = await requireApiRoles(["GURU"]);
  if (auth.error) return auth.error;

  const now = new Date();
  const date = getLocalDateString(now);

  const existing = await prisma.teacherAttendance.findUnique({
    where: { userId_date: { userId: auth.user.id, date } },
  });

  if (!existing) {
    return NextResponse.json(
      { error: "Anda belum melakukan Absen Masuk hari ini." },
      { status: 400 }
    );
  }

  if (existing.status === "IZIN" || existing.status === "SAKIT") {
    return NextResponse.json(
      { error: "Tidak dapat Absen Pulang saat status Izin/Sakit." },
      { status: 400 }
    );
  }

  if (existing.checkOutAt) {
    return NextResponse.json(
      { error: "Anda sudah melakukan Absen Pulang hari ini.", record: existing },
      { status: 409 }
    );
  }

  const record = await prisma.teacherAttendance.update({
    where: { id: existing.id },
    data: { checkOutAt: now },
  });

  await recordAttendanceAudit({
    entityType: "TEACHER",
    entityId: record.id,
    action: "UPDATE",
    previousData: { checkOutAt: null },
    newData: { checkOutAt: now.toISOString() },
    changedById: auth.user.id,
  });

  return NextResponse.json({ record });
}
