import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { prisma } from "@/lib/prisma";
import { requireApiRoles } from "@/lib/auth/api-guards";
import { hasRole } from "@/lib/auth/rbac";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRoles(["ADMIN", "WALI_KELAS"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const student = await prisma.student.findUnique({
    where: { id },
    include: { classroom: true },
  });

  if (!student) {
    return NextResponse.json({ error: "Siswa tidak ditemukan." }, { status: 404 });
  }

  const isAdmin = hasRole(auth.user.roles, "ADMIN");
  if (!isAdmin && student.classroom.homeroomTeacherId !== auth.user.id) {
    return NextResponse.json(
      { error: "Anda tidak memiliki akses ke kartu QR siswa ini." },
      { status: 403 }
    );
  }

  const dataUrl = await QRCode.toDataURL(student.qrToken, {
    width: 300,
    margin: 2,
    errorCorrectionLevel: "M",
  });

  return NextResponse.json({
    studentId: student.id,
    qrToken: student.qrToken,
    dataUrl,
  });
}
