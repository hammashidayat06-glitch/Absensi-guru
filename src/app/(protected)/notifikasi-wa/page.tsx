import { MessageCircle } from "lucide-react";
import { WhatsAppLogsView } from "@/components/whatsapp/WhatsAppLogsView";
import { requireAnyRole } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";

export default async function WhatsAppLogsPage() {
  await requireAnyRole(["ADMIN"]);
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
          <MessageCircle className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Notifikasi WhatsApp</h1>
          <p className="text-sm text-slate-600">
            Pantau status pengiriman otomatis dan kirim ulang pesan yang gagal.
          </p>
        </div>
      </div>
      <WhatsAppLogsView />
    </div>
  );
}
