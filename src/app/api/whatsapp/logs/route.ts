import { NextResponse } from "next/server";
import type { WhatsAppStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiRoles } from "@/lib/auth/api-guards";

export async function GET(request: Request) {
  const auth = await requireApiRoles(["ADMIN"]);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const statusParam = searchParams.get("status");
  const validStatuses = ["PENDING", "SENT", "FAILED", "SKIPPED"];

  const logs = await prisma.whatsAppLog.findMany({
    where:
      statusParam && validStatuses.includes(statusParam)
        ? { status: statusParam as WhatsAppStatus }
        : undefined,
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      student: {
        select: {
          nis: true,
          fullName: true,
          classroom: { select: { name: true } },
        },
      },
    },
  });

  const summary = await prisma.whatsAppLog.groupBy({
    by: ["status"],
    _count: { _all: true },
  });

  return NextResponse.json({
    logs,
    summary: Object.fromEntries(summary.map((s) => [s.status, s._count._all])),
  });
}
