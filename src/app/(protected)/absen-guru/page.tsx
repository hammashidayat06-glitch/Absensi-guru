import { Clock } from "lucide-react";
import { TeacherAttendanceView } from "@/components/attendance/TeacherAttendanceView";
import { requireAnyRole } from "@/lib/auth/guards";
import { hasRole } from "@/lib/auth/rbac";
import { getLocalDateString } from "@/lib/date";

export const dynamic = "force-dynamic";

export default async function TeacherAttendancePage() {
  const user = await requireAnyRole(["GURU", "ADMIN"]);
  const todayDate = getLocalDateString();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
          <Clock className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Absen Guru</h1>
          <p className="text-sm text-slate-600">
            Absen masuk, absen pulang, pengajuan izin/sakit, dan koreksi Admin.
          </p>
        </div>
      </div>
      <TeacherAttendanceView
        currentUserId={user.id}
        isGuru={hasRole(user.roles, "GURU")}
        isAdmin={hasRole(user.roles, "ADMIN")}
        todayDate={todayDate}
      />
    </div>
  );
}
