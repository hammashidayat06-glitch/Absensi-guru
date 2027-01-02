import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRoles } from "@/lib/auth/api-guards";
import { parseStudentsExcelBuffer } from "@/lib/excel/students";

export async function POST(request: Request) {
  const auth = await requireApiRoles(["ADMIN"]);
  if (auth.error) return auth.error;

  const formData = await request.formData().catch(() => null);
  const file = formData?.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "File Excel (.xlsx) wajib diunggah." },
      { status: 400 }
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const { rows, errors: parseErrors } = await parseStudentsExcelBuffer(buffer);
  const classes = await prisma.classroom.findMany();
  const classMap = new Map(classes.map((c) => [c.name.toLowerCase(), c.id]));

  let importedCount = 0;
  let updatedCount = 0;
  const rowErrors = [...parseErrors];

  for (const row of rows) {
    let classroomId = classMap.get(row.className.toLowerCase());
    if (!classroomId) {
      // Auto-create classroom if not found to make first-time school import smooth
      const gradeMatch = row.className.match(/^\d+/);
      const createdClass = await prisma.classroom.create({
        data: {
          name: row.className,
          gradeLevel: gradeMatch?.[0] ?? "-",
          isActive: true,
        },
      });
      classroomId = createdClass.id;
      classMap.set(row.className.toLowerCase(), createdClass.id);
    }

    try {
      const existing = await prisma.student.findUnique({ where: { nis: row.nis } });
      if (existing) {
        await prisma.student.update({
          where: { nis: row.nis },
          data: {
            fullName: row.fullName,
            classroomId,
            parentName: row.parentName,
            parentPhone: row.parentPhone,
            parentConsent: row.parentConsent,
            isActive: true,
          },
        });
        updatedCount += 1;
      } else {
        await prisma.student.create({
          data: {
            nis: row.nis,
            fullName: row.fullName,
            classroomId,
            qrToken: `STU-${row.nis}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
            parentName: row.parentName,
            parentPhone: row.parentPhone,
            parentConsent: row.parentConsent,
            isActive: true,
          },
        });
        importedCount += 1;
      }
    } catch (error) {
      rowErrors.push({
        rowNumber: row.rowNumber,
        message: error instanceof Error ? error.message : "Gagal menyimpan baris.",
      });
    }
  }

  return NextResponse.json({
    importedCount,
    updatedCount,
    errors: rowErrors,
  });
}
