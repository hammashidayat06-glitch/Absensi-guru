import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRoles } from "@/lib/auth/api-guards";
import { studentSchema } from "@/lib/validation/domain";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRoles(["ADMIN"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = studentSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data siswa tidak valid." },
      { status: 400 }
    );
  }

  const existing = await prisma.student.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Siswa tidak ditemukan." }, { status: 404 });
  }

  if (parsed.data.nis && parsed.data.nis !== existing.nis) {
    const duplicate = await prisma.student.findFirst({
      where: { nis: parsed.data.nis, NOT: { id } },
    });
    if (duplicate) {
      return NextResponse.json(
        { error: `NIS "${parsed.data.nis}" sudah digunakan siswa lain.` },
        { status: 409 }
      );
    }
  }

  const student = await prisma.student.update({
    where: { id },
    data: parsed.data,
    include: {
      classroom: { select: { id: true, name: true, gradeLevel: true } },
    },
  });

  return NextResponse.json({ student });
}
