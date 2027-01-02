import { BarChart3 } from "lucide-react";
import { ReportsView } from "@/components/reports/ReportsView";
import { requireAnyRole } from "@/lib/auth/guards";
import { hasAnyRole } from "@/lib/auth/rbac";
import { getLocalDateString, getLocalMonthString } from "@/lib/date";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const user = await requireAnyRole(["ADMIN", "KEPALA_SEKOLAH", "WALI_KELAS"]);
  const canViewTeachers = hasAnyRole(user.roles, ["ADMIN", "KEPALA_SEKOLAH"]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
          <BarChart3 className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Rekap & Laporan</h1>
          <p className="text-sm text-slate-600">
            Rekap harian dan bulanan per kelas atau guru, lengkap dengan unduh Excel.
          </p>
        </div>
      </div>
      <ReportsView
        canViewTeachers={canViewTeachers}
        todayDate={getLocalDateString()}
        currentMonth={getLocalMonthString()}
      />
    </div>
  );
}
