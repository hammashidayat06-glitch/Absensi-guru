import type { UserRole } from "./types";

export const ALL_ROLES: readonly UserRole[] = [
  "ADMIN",
  "GURU",
  "WALI_KELAS",
  "PETUGAS_PIKET",
  "KEPALA_SEKOLAH",
] as const;

export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: "Admin (TU/Operator)",
  GURU: "Guru",
  WALI_KELAS: "Wali Kelas",
  PETUGAS_PIKET: "Petugas Piket",
  KEPALA_SEKOLAH: "Kepala Sekolah",
};

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  ADMIN: "Kelola data master, pengaturan jam/libur, koreksi absen, dan unduh rekap.",
  GURU: "Absen masuk dan pulang, serta ajukan izin atau sakit.",
  WALI_KELAS: "Lihat dan koreksi kehadiran siswa di kelasnya.",
  PETUGAS_PIKET: "Scan kartu QR siswa saat masuk sekolah.",
  KEPALA_SEKOLAH: "Lihat ringkasan kehadiran dan laporan bulanan.",
};

export const ROLE_BADGE_STYLES: Record<UserRole, string> = {
  ADMIN: "bg-indigo-50 text-indigo-700 border-indigo-200",
  GURU: "bg-emerald-50 text-emerald-700 border-emerald-200",
  WALI_KELAS: "bg-sky-50 text-sky-700 border-sky-200",
  PETUGAS_PIKET: "bg-amber-50 text-amber-800 border-amber-200",
  KEPALA_SEKOLAH: "bg-purple-50 text-purple-700 border-purple-200",
};

export interface NavModuleItem {
  id: string;
  label: string;
  description: string;
  href: string;
  icon:
    | "layout-dashboard"
    | "database"
    | "settings"
    | "clock"
    | "clipboard-check"
    | "qr-code"
    | "bar-chart"
    | "key-round";
  allowedRoles: UserRole[] | "ALL";
  comingSoon?: boolean;
}

export const NAV_MODULES: readonly NavModuleItem[] = [
  {
    id: "dashboard",
    label: "Beranda",
    description: "Ringkasan akun dan akses cepat sesuai peran Anda.",
    href: "/dashboard",
    icon: "layout-dashboard",
    allowedRoles: "ALL",
  },
  {
    id: "master-data",
    label: "Data Master",
    description: "Kelola guru, siswa, kelas, kartu QR, dan impor Excel.",
    href: "/dashboard#master-data",
    icon: "database",
    allowedRoles: ["ADMIN"],
    comingSoon: true,
  },
  {
    id: "absen-guru",
    label: "Absen Guru",
    description: "Absen masuk, pulang, serta pengajuan izin atau sakit.",
    href: "/dashboard#absen-guru",
    icon: "clock",
    allowedRoles: ["GURU"],
    comingSoon: true,
  },
  {
    id: "absen-kelas",
    label: "Absen Kelas",
    description: "Lihat dan koreksi kehadiran siswa di kelas Anda.",
    href: "/dashboard#absen-kelas",
    icon: "clipboard-check",
    allowedRoles: ["WALI_KELAS", "ADMIN"],
    comingSoon: true,
  },
  {
    id: "scan-qr",
    label: "Scan Kartu QR",
    description: "Pindai kartu QR siswa di gerbang sekolah.",
    href: "/dashboard#scan-qr",
    icon: "qr-code",
    allowedRoles: ["PETUGAS_PIKET", "ADMIN"],
    comingSoon: true,
  },
  {
    id: "laporan",
    label: "Ringkasan & Laporan",
    description: "Rekap harian dan bulanan per kelas atau guru, unduh Excel.",
    href: "/dashboard#laporan",
    icon: "bar-chart",
    allowedRoles: ["ADMIN", "KEPALA_SEKOLAH"],
    comingSoon: true,
  },
  {
    id: "pengaturan",
    label: "Pengaturan",
    description: "Jam masuk, batas terlambat, jam pulang, hari libur, dan notifikasi WA.",
    href: "/dashboard#pengaturan",
    icon: "settings",
    allowedRoles: ["ADMIN"],
    comingSoon: true,
  },
  {
    id: "change-password",
    label: "Ganti Kata Sandi",
    description: "Perbarui kata sandi akun Anda untuk keamanan.",
    href: "/change-password",
    icon: "key-round",
    allowedRoles: "ALL",
  },
];

export function hasRole(userRoles: readonly UserRole[], role: UserRole): boolean {
  return userRoles.includes(role);
}

export function hasAnyRole(
  userRoles: readonly UserRole[],
  allowedRoles: readonly UserRole[]
): boolean {
  return allowedRoles.some((role) => userRoles.includes(role));
}

export function getNavItemsForRoles(userRoles: readonly UserRole[]): NavModuleItem[] {
  return NAV_MODULES.filter(
    (item) => item.allowedRoles === "ALL" || hasAnyRole(userRoles, item.allowedRoles)
  );
}
