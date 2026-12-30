import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export default function ForbiddenPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-12 text-center">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">
          Akses Ditolak (403)
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Akun Anda tidak memiliki peran yang sesuai untuk membuka halaman ini.
          Hubungi Admin sekolah jika Anda memerlukan akses tambahan.
        </p>
        <Link
          href="/dashboard"
          className="mt-6 inline-flex items-center justify-center rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
        >
          Kembali ke Beranda
        </Link>
      </div>
    </main>
  );
}
