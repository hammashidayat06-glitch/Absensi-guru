import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth, requireApiRoles } from "@/lib/auth/api-guards";
import { schoolSettingsSchema } from "@/lib/validation/domain";

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const settings = await prisma.schoolSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      schoolName: "SMP Negeri 1 Contoh",
      checkInTime: "07:00",
      lateThresholdTime: "07:15",
      checkOutTime: "15:00",
    },
  });

  return NextResponse.json({ settings });
}

export async function PUT(request: Request) {
  const auth = await requireApiRoles(["ADMIN"]);
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = schoolSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data pengaturan tidak valid." },
      { status: 400 }
    );
  }

  const settings = await prisma.schoolSettings.upsert({
    where: { id: "default" },
    update: {
      ...parsed.data,
      updatedById: auth.user.id,
    },
    create: {
      id: "default",
      ...parsed.data,
      updatedById: auth.user.id,
    },
  });

  return NextResponse.json({ settings });
}
