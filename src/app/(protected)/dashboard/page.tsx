import Link from "next/link";
import { ArrowRight, CheckCircle2, KeyRound, ShieldCheck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireActiveAuth } from "@/lib/auth/guards";
import {
  getNavItemsForRoles,
  hasAnyRole,
  ROLE_BADGE_STYLES,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
} from "@/lib/auth/rbac";
import { formatIndonesianDate, getLocalDateString } from "@/lib/date";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireActiveAuth();
  const today = getLocalDateString();
  const canSeeSummary = hasAnyRole(user.roles, [
    "ADMIN",
    "KEPALA_SEKOLAH",
    "WALI_KELAS",
  ]);

  const [studentCount, teacherCount, studentPresentToday, teacherPresentToday, waFailedCount] =
    canSeeSummary
      ? await Promise.all([
          prisma.student.count({ where: { isActive: true } }),
          prisma.user.count({
            where: { isActive: true, roles: { some: { role: "GURU" } } },
          }),
          prisma.studentAttendance.count({
            where: {
              date: today,
              status: { in: ["HADIR", "TERLAMBAT"] },
            },
          }),
          prisma.teacherAttendance.count({
            where: {
              date: today,
              status: { in: ["HADIR", "TERLAMBAT"] },
            },
          }),
          prisma.whatsAppLog.count({ where: { status: "FAILED" } }),
        ])
      : [0, 0, 0, 0, 0];

  const modules = getNavItemsForRoles(user.roles).filter(
    (item) => item.id !== "dashboard" && item.id !== "change-password"
  );

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>{formatIndonesianDate(today)}</span>
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
              Selamat datang, {user.fullName}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Username: <span className="font-medium">{user.username}</span>
              {user.email && (
                <>
                  {" · "}Email:{" "}
                  <span className="font-medium">{user.email}</span>
                </>
              )}
            </p>
          </div>

          <Link
            href="/change-password"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <KeyRound className="h-4 w-4" />
            <span>Ganti Kata Sandi</span>
          </Link>
        </div>
      </section>

      {canSeeSummary && (
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Siswa Hadir Hari Ini</p>
            <p className="mt-1.5 text-2xl font-bold text-slate-900">
              {studentPresentToday}
              <span className="ml-1 text-sm font-normal text-slate-500">
                / {studentCount}
              </span>
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Guru Hadir Hari Ini</p>
            <p className="mt-1.5 text-2xl font-bold text-slate-900">
              {teacherPresentToday}
              <span className="ml-1 text-sm font-normal text-slate-500">
                / {teacherCount}
              </span>
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Total Siswa Aktif</p>
            <p className="mt-1.5 text-2xl font-bold text-slate-900">{studentCount}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">WA Gagal Terkirim</p>
            <p
              className={`mt-1.5 text-2xl font-bold ${
                waFailedCount > 0 ? "text-red-600" : "text-emerald-700"
              }`}
            >
              {waFailedCount}
            </p>
          </div>
        </section>
      )}

      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          <h2 className="text-base font-semibold text-slate-900">
            Peran & Hak Akses Anda
          </h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {user.roles.map((role) => (
            <div
              key={role}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${ROLE_BADGE_STYLES[role]}`}
              >
                {ROLE_LABELS[role]}
              </span>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                {ROLE_DESCRIPTIONS[role]}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900">
          Modul Tersedia untuk Peran Anda
        </h2>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-emerald-300 hover:shadow-md"
            >
              <div>
                <h3 className="text-sm font-semibold text-slate-900 group-hover:text-emerald-700">
                  {item.label}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>
              <div className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                <span>Buka modul</span>
                <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
