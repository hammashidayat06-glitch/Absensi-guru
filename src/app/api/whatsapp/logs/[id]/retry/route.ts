import { NextResponse } from "next/server";
import { requireApiRoles } from "@/lib/auth/api-guards";
import { retryWhatsAppLog } from "@/lib/whatsapp/service";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRoles(["ADMIN"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const result = await retryWhatsAppLog(id);

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ log: result.log });
}
