import { School } from "lucide-react";
import { ClassesManager } from "@/components/master/ClassesManager";
import { requireAnyRole } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";

export default async function MasterClassesPage() {
  await requireAnyRole(["ADMIN"]);
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
          <School className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Data Kelas</h1>
          <p className="text-sm text-slate-600">
            Kelola rombongan belajar dan penugasan wali kelas.
          </p>
        </div>
      </div>
      <ClassesManager />
    </div>
  );
}
