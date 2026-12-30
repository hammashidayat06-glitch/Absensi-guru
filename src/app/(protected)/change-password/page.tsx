import { AlertTriangle, KeyRound } from "lucide-react";
import { ChangePasswordForm } from "@/components/auth/ChangePasswordForm";
import { requireAuth } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";

export default async function ChangePasswordPage() {
  const user = await requireAuth();

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Ganti Kata Sandi
            </h1>
            <p className="text-sm text-slate-600">
              Perbarui kata sandi untuk akun {user.username}.
            </p>
          </div>
        </div>
      </div>

      {user.mustChangePassword && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="font-semibold">Wajib ganti kata sandi</p>
            <p className="mt-0.5 text-amber-800">
              Demi keamanan akun, Anda harus mengganti kata sandi sebelum
              mengakses fitur aplikasi lainnya.
            </p>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <ChangePasswordForm mustChangePassword={user.mustChangePassword} />
      </div>

      <p className="text-xs leading-relaxed text-slate-500">
        Setelah kata sandi diubah, semua sesi login Anda di perangkat lain akan
        otomatis dikeluarkan. Sesi di perangkat ini tetap aktif.
      </p>
    </div>
  );
}
