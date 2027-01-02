import { QrCode } from "lucide-react";
import { QrScannerView } from "@/components/qr/QrScannerView";
import { requireAnyRole } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";

export default async function QrScannerPage() {
  await requireAnyRole(["PETUGAS_PIKET", "ADMIN"]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
          <QrCode className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Scan Kartu QR Siswa</h1>
          <p className="text-sm text-slate-600">
            Scan kedua di hari yang sama tidak akan mengirim ulang pesan WhatsApp.
          </p>
        </div>
      </div>
      <QrScannerView />
    </div>
  );
}
