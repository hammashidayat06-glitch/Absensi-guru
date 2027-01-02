import { IdCard } from "lucide-react";
import { QrCardsView } from "@/components/qr/QrCardsView";
import { requireAnyRole } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function QrCardsPage() {
  await requireAnyRole(["ADMIN", "WALI_KELAS"]);
  const settings = await prisma.schoolSettings.findUnique({
    where: { id: "default" },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 print:hidden">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
          <IdCard className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Kartu QR Siswa</h1>
          <p className="text-sm text-slate-600">
            Generate dan cetak kartu QR unik tiap siswa untuk dipindai di gerbang.
          </p>
        </div>
      </div>
      <QrCardsView schoolName={settings?.schoolName ?? "Sekolah"} />
    </div>
  );
}
