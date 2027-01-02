import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRoles } from "@/lib/auth/api-guards";
import { hasRole } from "@/lib/auth/rbac";
import { classroomSchema } from "@/lib/validation/domain";

export async function GET() {
  const auth = await requireApiRoles([
    "ADMIN",
    "WALI_KELAS",
    "KEPALA_SEKOLAH",
  ]);
  if (auth.error) return auth.error;

  const canViewAll = hasRole(auth.user.roles, "ADMIN") || hasRole(auth.user.roles, "KEPALA_SEKOLAH");

  const classes = await prisma.classroom.findMany({
    where: canViewAll ? undefined : { homeroomTeacherId: auth.user.id },
    orderBy: [{ gradeLevel: "asc" }, { name: "asc" }],
    include: {
      homeroomTeacher: {
        select: { id: true, fullName: true, username: true },
      },
      _count: {
        select: { students: { where: { isActive: true } } },
      },
    },
  });

  return NextResponse.json({ classes });
}

export async function POST(request: Request) {
  const auth = await requireApiRoles(["ADMIN"]);
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = classroomSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data kelas tidak valid." },
      { status: 400 }
    );
  }

  const existing = await prisma.classroom.findUnique({
    where: { name: parsed.data.name },
  });
  if (existing) {
    return NextResponse.json(
      { error: `Kelas "${parsed.data.name}" sudah terdaftar.` },
      { status: 409 }
    );
  }

  const classroom = await prisma.classroom.create({
    data: {
      name: parsed.data.name,
      gradeLevel: parsed.data.gradeLevel,
      homeroomTeacherId: parsed.data.homeroomTeacherId,
      isActive: parsed.data.isActive ?? true,
    },
    include: {
      homeroomTeacher: { select: { id: true, fullName: true, username: true } },
      _count: { select: { students: true } },
    },
  });

  return NextResponse.json({ classroom }, { status: 201 });
}
