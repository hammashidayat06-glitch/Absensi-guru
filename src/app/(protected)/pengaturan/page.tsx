import { Settings } from "lucide-react";
import { SettingsManager } from "@/components/settings/SettingsManager";
import { requireAnyRole } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  await requireAnyRole(["ADMIN"]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
          <Settings className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Pengaturan Sekolah</h1>
          <p className="text-sm text-slate-600">
            Atur jam masuk, batas terlambat, jam pulang, dan daftar hari libur.
          </p>
        </div>
      </div>
      <SettingsManager />
    </div>
  );
}
