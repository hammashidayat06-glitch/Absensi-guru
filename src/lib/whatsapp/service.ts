import { prisma } from "@/lib/prisma";
import { getLocalTimeString } from "@/lib/date";
import { getWhatsAppProvider, type WhatsAppProvider } from "./provider";

export function formatAttendanceMessage(
  studentName: string,
  className: string,
  timeHHmm: string
): string {
  return `Yth. Bapak/Ibu, ananda ${studentName} (${className}) telah hadir di sekolah pukul ${timeHHmm}.`;
}

export async function dispatchStudentArrivalWhatsApp(
  params: {
    studentAttendanceId: string;
    studentId: string;
    studentName: string;
    className: string;
    parentPhone: string | null;
    parentConsent: boolean;
    checkInAt: Date;
  },
  provider: WhatsAppProvider = getWhatsAppProvider()
) {
  const timeHHmm = getLocalTimeString(params.checkInAt);
  const message = formatAttendanceMessage(
    params.studentName,
    params.className,
    timeHHmm
  );

  // Never throw back to caller: attendance must stay saved even if WA fails/skips.
  if (!params.parentConsent) {
    return prisma.whatsAppLog.create({
      data: {
        studentAttendanceId: params.studentAttendanceId,
        studentId: params.studentId,
        recipientPhone: params.parentPhone ?? "",
        message,
        status: "SKIPPED",
        provider: provider.name,
        errorMessage: "Persetujuan orang tua belum diaktifkan.",
        attempts: 0,
      },
    });
  }

  if (!params.parentPhone) {
    return prisma.whatsAppLog.create({
      data: {
        studentAttendanceId: params.studentAttendanceId,
        studentId: params.studentId,
        recipientPhone: "",
        message,
        status: "SKIPPED",
        provider: provider.name,
        errorMessage: "Nomor WhatsApp orang tua belum diisi.",
        attempts: 0,
      },
    });
  }

  let result;
  try {
    result = await provider.sendMessage({
      to: params.parentPhone,
      message,
    });
  } catch (error) {
    result = {
      ok: false,
      provider: provider.name,
      errorMessage:
        error instanceof Error ? error.message : "Error tidak terduga saat kirim WA.",
    };
  }

  const now = new Date();
  return prisma.whatsAppLog.create({
    data: {
      studentAttendanceId: params.studentAttendanceId,
      studentId: params.studentId,
      recipientPhone: params.parentPhone,
      message,
      status: result.ok ? "SENT" : "FAILED",
      provider: result.provider,
      errorMessage: result.ok ? null : (result.errorMessage ?? "Gagal mengirim."),
      attempts: 1,
      lastAttemptAt: now,
      sentAt: result.ok ? now : null,
    },
  });
}

export async function retryWhatsAppLog(
  logId: string,
  provider: WhatsAppProvider = getWhatsAppProvider()
) {
  const existing = await prisma.whatsAppLog.findUnique({
    where: { id: logId },
    include: { student: true },
  });

  if (!existing) {
    return { error: "Log WhatsApp tidak ditemukan.", status: 404 as const };
  }

  if (existing.status === "SENT") {
    return { error: "Pesan ini sudah terkirim.", status: 400 as const };
  }

  const targetPhone = existing.recipientPhone || existing.student.parentPhone || "";
  if (!existing.student.parentConsent || !targetPhone) {
    return {
      error: "Pastikan nomor WA orang tua terisi dan persetujuan WA aktif.",
      status: 400 as const,
    };
  }

  let result;
  try {
    result = await provider.sendMessage({
      to: targetPhone,
      message: existing.message,
    });
  } catch (error) {
    result = {
      ok: false,
      provider: provider.name,
      errorMessage:
        error instanceof Error ? error.message : "Error tidak terduga saat kirim ulang.",
    };
  }

  const now = new Date();
  const updated = await prisma.whatsAppLog.update({
    where: { id: logId },
    data: {
      recipientPhone: targetPhone,
      status: result.ok ? "SENT" : "FAILED",
      provider: result.provider,
      errorMessage: result.ok ? null : (result.errorMessage ?? "Gagal mengirim ulang."),
      attempts: existing.attempts + 1,
      lastAttemptAt: now,
      sentAt: result.ok ? now : null,
    },
  });

  return { log: updated, status: 200 as const };
}
