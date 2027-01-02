import { Users } from "lucide-react";
import { TeachersManager } from "@/components/master/TeachersManager";
import { requireAnyRole } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";

export default async function MasterTeachersPage() {
  await requireAnyRole(["ADMIN"]);
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
          <Users className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Data Guru & Akun</h1>
          <p className="text-sm text-slate-600">
            Tambah, ubah peran (multi-role), atau nonaktifkan akun pengguna.
          </p>
        </div>
      </div>
      <TeachersManager />
    </div>
  );
}
