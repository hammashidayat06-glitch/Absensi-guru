import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  KeyRound,
  ShieldCheck,
} from "lucide-react";
import { requireActiveAuth } from "@/lib/auth/guards";
import {
  getNavItemsForRoles,
  ROLE_BADGE_STYLES,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
} from "@/lib/auth/rbac";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireActiveAuth();
  const modules = getNavItemsForRoles(user.roles).filter(
    (item) => item.id !== "dashboard" && item.id !== "change-password"
  );

  const formattedLastLogin = user.lastLoginAt
    ? new Intl.DateTimeFormat("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(user.lastLoginAt))
    : "Login pertama";

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Akun Aktif</span>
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

        <div className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-500">
          Login terakhir: {formattedLastLogin}
        </div>
      </section>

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
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Modul Tersedia untuk Peran Anda
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Modul berikut akan diaktifkan secara bertahap sesuai roadmap PRD.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((item) => (
            <div
              key={item.id}
              id={item.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {item.label}
                  </h3>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                    Segera hadir
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>
              <div className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-slate-400">
                <span>Tahap berikutnya</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
