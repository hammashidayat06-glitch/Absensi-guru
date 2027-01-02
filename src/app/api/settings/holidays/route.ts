import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth, requireApiRoles } from "@/lib/auth/api-guards";
import { holidaySchema } from "@/lib/validation/domain";

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const holidays = await prisma.holiday.findMany({
    orderBy: { date: "asc" },
  });

  return NextResponse.json({ holidays });
}

export async function POST(request: Request) {
  const auth = await requireApiRoles(["ADMIN"]);
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = holidaySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data hari libur tidak valid." },
      { status: 400 }
    );
  }

  const existing = await prisma.holiday.findUnique({
    where: { date: parsed.data.date },
  });
  if (existing) {
    return NextResponse.json(
      { error: "Tanggal hari libur tersebut sudah terdaftar." },
      { status: 409 }
    );
  }

  const holiday = await prisma.holiday.create({
    data: parsed.data,
  });

  return NextResponse.json({ holiday }, { status: 201 });
}
