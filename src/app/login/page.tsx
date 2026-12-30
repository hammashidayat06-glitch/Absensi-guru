import { redirect } from "next/navigation";
import { GraduationCap } from "lucide-react";
import { LoginForm } from "@/components/auth/LoginForm";
import { getCurrentUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

interface LoginPageProps {
  searchParams: Promise<{ next?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const user = await getCurrentUser();
  if (user) {
    redirect(user.mustChangePassword ? "/change-password" : "/dashboard");
  }

  const params = await searchParams;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-10 sm:px-6">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md shadow-emerald-600/20">
            <GraduationCap className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Aplikasi Absensi Sekolah
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Masuk dengan akun guru, staf, atau administrator Anda.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <LoginForm nextPath={params.next} />
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-slate-100/80 px-4 py-3 text-center text-xs leading-relaxed text-slate-600">
          Orang tua siswa tidak memerlukan akun login. Notifikasi kehadiran akan
          dikirim otomatis melalui WhatsApp.
        </div>
      </div>
    </main>
  );
}
