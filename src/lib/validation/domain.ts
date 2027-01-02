import { z } from "zod";
import { ALL_ROLES } from "@/lib/auth/rbac";

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;
const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const schoolSettingsSchema = z.object({
  schoolName: z
    .string()
    .trim()
    .min(2, "Nama sekolah minimal 2 karakter.")
    .max(120, "Nama sekolah terlalu panjang."),
  checkInTime: z.string().regex(timeRegex, "Format jam masuk harus HH:mm."),
  lateThresholdTime: z
    .string()
    .regex(timeRegex, "Format batas terlambat harus HH:mm."),
  checkOutTime: z.string().regex(timeRegex, "Format jam pulang harus HH:mm."),
});

export const holidaySchema = z.object({
  date: z.string().regex(dateRegex, "Format tanggal harus YYYY-MM-DD."),
  name: z
    .string()
    .trim()
    .min(2, "Nama hari libur minimal 2 karakter.")
    .max(120, "Nama hari libur terlalu panjang."),
});

const roleEnum = z.enum(ALL_ROLES as [string, ...string[]]);

export const createTeacherSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Username minimal 3 karakter.")
    .max(60)
    .regex(/^[a-zA-Z0-9._-]+$/, "Username hanya boleh huruf, angka, titik, _, atau -.")
    .transform((v) => v.toLowerCase()),
  email: z
    .string()
    .trim()
    .email("Format email tidak valid.")
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v.toLowerCase() : null)),
  fullName: z.string().trim().min(2, "Nama lengkap minimal 2 karakter.").max(120),
  password: z.string().min(8, "Kata sandi minimal 8 karakter.").max(128),
  roles: z.array(roleEnum).min(1, "Pilih minimal satu peran."),
});

export const updateTeacherSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Format email tidak valid.")
    .optional()
    .or(z.literal(""))
    .transform((v) => (v === undefined ? undefined : v ? v.toLowerCase() : null)),
  fullName: z.string().trim().min(2).max(120).optional(),
  roles: z.array(roleEnum).min(1, "Pilih minimal satu peran.").optional(),
  isActive: z.boolean().optional(),
  resetPassword: z.string().min(8, "Kata sandi baru minimal 8 karakter.").max(128).optional(),
});

export const classroomSchema = z.object({
  name: z.string().trim().min(1, "Nama kelas wajib diisi.").max(40),
  gradeLevel: z.string().trim().min(1, "Tingkat kelas wajib diisi.").max(20),
  homeroomTeacherId: z.string().trim().optional().nullable().transform((v) => v || null),
  isActive: z.boolean().optional(),
});

export const studentSchema = z.object({
  nis: z.string().trim().min(1, "NIS wajib diisi.").max(40),
  fullName: z.string().trim().min(2, "Nama siswa minimal 2 karakter.").max(120),
  classroomId: z.string().trim().min(1, "Kelas wajib dipilih."),
  parentName: z.string().trim().max(120).optional().nullable().transform((v) => v || null),
  parentPhone: z
    .string()
    .trim()
    .max(25)
    .optional()
    .nullable()
    .transform((v) => (v ? normalizePhoneNumber(v) : null)),
  parentConsent: z.boolean().default(false),
  isActive: z.boolean().optional(),
});

export function normalizePhoneNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith("8")) {
    return `62${digits}`;
  }
  return digits;
}

export const teacherLeaveSchema = z.object({
  date: z.string().regex(dateRegex, "Format tanggal harus YYYY-MM-DD.").optional(),
  status: z.enum(["IZIN", "SAKIT"]),
  note: z.string().trim().min(3, "Keterangan minimal 3 karakter.").max(300),
});

export const teacherCorrectionSchema = z.object({
  status: z.enum(["HADIR", "TERLAMBAT", "IZIN", "SAKIT"]),
  note: z.string().trim().max(300).optional().nullable(),
  reason: z.string().trim().min(3, "Alasan koreksi wajib diisi.").max(300),
});

export const studentManualAttendanceSchema = z.object({
  studentId: z.string().trim().min(1, "Siswa wajib dipilih."),
  date: z.string().regex(dateRegex, "Format tanggal harus YYYY-MM-DD."),
  status: z.enum(["HADIR", "TERLAMBAT", "IZIN", "SAKIT", "ALPA"]),
  note: z.string().trim().max(300).optional().nullable(),
  reason: z.string().trim().max(300).optional().nullable(),
});

export const studentCorrectionSchema = z.object({
  status: z.enum(["HADIR", "TERLAMBAT", "IZIN", "SAKIT", "ALPA"]),
  note: z.string().trim().max(300).optional().nullable(),
  reason: z.string().trim().min(3, "Alasan koreksi wajib diisi.").max(300),
});

export const qrScanSchema = z.object({
  code: z.string().trim().min(1, "Kode QR wajib diisi.").max(120),
});
