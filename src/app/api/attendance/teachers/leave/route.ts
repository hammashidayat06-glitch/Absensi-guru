import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRoles } from "@/lib/auth/api-guards";
import { recordAttendanceAudit } from "@/lib/audit";
import { getLocalDateString } from "@/lib/date";
import { teacherLeaveSchema } from "@/lib/validation/domain";

export async function POST(request: Request) {
  const auth = await requireApiRoles(["GURU"]);
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = teacherLeaveSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data izin/sakit tidak valid." },
      { status: 400 }
    );
  }

  const date = parsed.data.date || getLocalDateString();

  const existing = await prisma.teacherAttendance.findUnique({
    where: { userId_date: { userId: auth.user.id, date } },
  });

  if (existing) {
    return NextResponse.json(
      { error: "Sudah ada catatan kehadiran pada tanggal tersebut." },
      { status: 409 }
    );
  }

  const record = await prisma.teacherAttendance.create({
    data: {
      userId: auth.user.id,
      date,
      status: parsed.data.status,
      note: parsed.data.note,
    },
  });

  await recordAttendanceAudit({
    entityType: "TEACHER",
    entityId: record.id,
    action: "CREATE",
    newData: {
      date,
      status: parsed.data.status,
      note: parsed.data.note,
    },
    changedById: auth.user.id,
  });

  return NextResponse.json({ record }, { status: 201 });
}
