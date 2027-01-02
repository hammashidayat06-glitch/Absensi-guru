import { Database } from "lucide-react";
import { StudentsManager } from "@/components/master/StudentsManager";
import { requireAnyRole } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";

export default async function MasterStudentsPage() {
  await requireAnyRole(["ADMIN"]);
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
          <Database className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Data Siswa</h1>
          <p className="text-sm text-slate-600">
            Kelola data siswa, persetujuan WA orang tua, dan impor dari Excel.
          </p>
        </div>
      </div>
      <StudentsManager />
    </div>
  );
}
