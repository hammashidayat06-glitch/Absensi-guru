import type { AttendanceEntityType, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function recordAttendanceAudit(params: {
  entityType: AttendanceEntityType;
  entityId: string;
  action: "CREATE" | "UPDATE" | "CORRECT";
  previousData?: Prisma.InputJsonValue | null;
  newData: Prisma.InputJsonValue;
  reason?: string | null;
  changedById: string | null;
}) {
  return prisma.attendanceAuditLog.create({
    data: {
      entityType: params.entityType,
      entityId: params.entityId,
      action: params.action,
      previousData: params.previousData ?? undefined,
      newData: params.newData,
      reason: params.reason ?? null,
      changedById: params.changedById,
    },
  });
}
