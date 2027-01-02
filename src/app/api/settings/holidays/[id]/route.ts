import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRoles } from "@/lib/auth/api-guards";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRoles(["ADMIN"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  await prisma.holiday.delete({ where: { id } }).catch(() => null);
  return NextResponse.json({ message: "Hari libur dihapus." });
}
