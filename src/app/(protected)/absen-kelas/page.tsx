import { ClipboardCheck } from "lucide-react";
import { StudentAttendanceView } from "@/components/attendance/StudentAttendanceView";
import { requireAnyRole } from "@/lib/auth/guards";
import { getLocalDateString } from "@/lib/date";

export const dynamic = "force-dynamic";

export default async function StudentAttendancePage() {
  await requireAnyRole(["WALI_KELAS", "ADMIN"]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
          <ClipboardCheck className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Absen Siswa (Manual & Koreksi)
          </h1>
          <p className="text-sm text-slate-600">
            Catat atau koreksi kehadiran siswa per kelas. Setiap koreksi dicatat
            di audit log.
          </p>
        </div>
      </div>
      <StudentAttendanceView todayDate={getLocalDateString()} />
    </div>
  );
}
