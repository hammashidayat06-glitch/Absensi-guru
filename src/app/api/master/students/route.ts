import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRoles } from "@/lib/auth/api-guards";
import { hasRole } from "@/lib/auth/rbac";
import { studentSchema } from "@/lib/validation/domain";

export async function GET(request: Request) {
  const auth = await requireApiRoles(["ADMIN", "WALI_KELAS"]);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const classroomId = searchParams.get("classroomId") || undefined;
  const includeInactive = searchParams.get("includeInactive") === "true";

  const isAdmin = hasRole(auth.user.roles, "ADMIN");

  const students = await prisma.student.findMany({
    where: {
      ...(includeInactive ? {} : { isActive: true }),
      ...(classroomId ? { classroomId } : {}),
      ...(isAdmin ? {} : { classroom: { homeroomTeacherId: auth.user.id } }),
    },
    orderBy: [{ classroom: { name: "asc" } }, { fullName: "asc" }],
    include: {
      classroom: {
        select: { id: true, name: true, gradeLevel: true },
      },
    },
  });

  return NextResponse.json({ students });
}

export async function POST(request: Request) {
  const auth = await requireApiRoles(["ADMIN"]);
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = studentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data siswa tidak valid." },
      { status: 400 }
    );
  }

  const existing = await prisma.student.findUnique({
    where: { nis: parsed.data.nis },
  });
  if (existing) {
    return NextResponse.json(
      { error: `NIS "${parsed.data.nis}" sudah terdaftar.` },
      { status: 409 }
    );
  }

  const qrToken = `STU-${parsed.data.nis}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

  const student = await prisma.student.create({
    data: {
      nis: parsed.data.nis,
      fullName: parsed.data.fullName,
      classroomId: parsed.data.classroomId,
      qrToken,
      parentName: parsed.data.parentName,
      parentPhone: parsed.data.parentPhone,
      parentConsent: parsed.data.parentConsent,
      isActive: parsed.data.isActive ?? true,
    },
    include: {
      classroom: { select: { id: true, name: true, gradeLevel: true } },
    },
  });

  return NextResponse.json({ student }, { status: 201 });
}
