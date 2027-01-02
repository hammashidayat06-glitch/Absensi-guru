import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRoles } from "@/lib/auth/api-guards";
import { classroomSchema } from "@/lib/validation/domain";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRoles(["ADMIN"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = classroomSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data kelas tidak valid." },
      { status: 400 }
    );
  }

  const existing = await prisma.classroom.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Kelas tidak ditemukan." }, { status: 404 });
  }

  if (parsed.data.name && parsed.data.name !== existing.name) {
    const duplicate = await prisma.classroom.findFirst({
      where: { name: parsed.data.name, NOT: { id } },
    });
    if (duplicate) {
      return NextResponse.json(
        { error: `Kelas "${parsed.data.name}" sudah digunakan.` },
        { status: 409 }
      );
    }
  }

  const classroom = await prisma.classroom.update({
    where: { id },
    data: parsed.data,
    include: {
      homeroomTeacher: { select: { id: true, fullName: true, username: true } },
      _count: { select: { students: true } },
    },
  });

  return NextResponse.json({ classroom });
}
