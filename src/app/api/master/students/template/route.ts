import { NextResponse } from "next/server";
import { requireApiRoles } from "@/lib/auth/api-guards";
import { generateStudentImportTemplate } from "@/lib/excel/students";

export async function GET() {
  const auth = await requireApiRoles(["ADMIN"]);
  if (auth.error) return auth.error;

  const buffer = await generateStudentImportTemplate();
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="template-impor-siswa.xlsx"',
    },
  });
}
