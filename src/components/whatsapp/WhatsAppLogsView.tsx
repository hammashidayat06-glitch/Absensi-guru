"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, RefreshCw } from "lucide-react";

interface WaLogItem {
  id: string;
  recipientPhone: string;
  message: string;
  status: "PENDING" | "SENT" | "FAILED" | "SKIPPED";
  provider: string;
  errorMessage: string | null;
  attempts: number;
  createdAt: string;
  student: {
    nis: string;
    fullName: string;
    classroom: { name: string };
  };
}

const BADGE: Record<WaLogItem["status"], string> = {
  SENT: "bg-emerald-50 text-emerald-700",
  FAILED: "bg-red-50 text-red-700",
  PENDING: "bg-amber-50 text-amber-800",
  SKIPPED: "bg-slate-100 text-slate-600",
};

export function WhatsAppLogsView() {
  const [logs, setLogs] = useState<WaLogItem[]>([]);
  const [summary, setSummary] = useState<Record<string, number>>({});
  const [filterStatus, setFilterStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadLogs(status: string) {
    setLoading(true);
    try {
      const qs = status ? `?status=${status}` : "";
      const res = await fetch(`/api/whatsapp/logs${qs}`);
      const data = await res.json();
      if (res.ok) {
        setLogs(data.logs ?? []);
        setSummary(data.summary ?? {});
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    async function init() {
      const qs = filterStatus ? `?status=${filterStatus}` : "";
      const res = await fetch(`/api/whatsapp/logs${qs}`);
      const data = await res.json();
      if (cancelled) return;
      if (res.ok) {
        setLogs(data.logs ?? []);
        setSummary(data.summary ?? {});
      }
      setLoading(false);
    }
    init();
    return () => {
      cancelled = true;
    };
  }, [filterStatus]);

  async function handleRetry(logId: string) {
    setError(null);
    setMessage(null);
    setRetryingId(logId);
    try {
      const res = await fetch(`/api/whatsapp/logs/${logId}/retry`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Gagal mengirim ulang pesan WA.");
        return;
      }
      setMessage(
        data.log.status === "SENT"
          ? "Pesan WA berhasil dikirim ulang."
          : `Pengiriman ulang masih gagal: ${data.log.errorMessage ?? "-"}`
      );
      await loadLogs(filterStatus);
    } finally {
      setRetryingId(null);
    }
  }

  return (
    <div className="space-y-5">
      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {message && (
        <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Terkirim</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">
            {summary.SENT ?? 0}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Gagal</p>
          <p className="mt-1 text-2xl font-bold text-red-600">
            {summary.FAILED ?? 0}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Dilewati</p>
          <p className="mt-1 text-2xl font-bold text-slate-600">
            {summary.SKIPPED ?? 0}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Menunggu</p>
          <p className="mt-1 text-2xl font-bold text-amber-700">
            {summary.PENDING ?? 0}
          </p>
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
          >
            <option value="">Semua Status</option>
            <option value="SENT">SENT</option>
            <option value="FAILED">FAILED</option>
            <option value="SKIPPED">SKIPPED</option>
            <option value="PENDING">PENDING</option>
          </select>
          <button
            type="button"
            onClick={() => loadLogs(filterStatus)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Muat Ulang</span>
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Siswa</th>
                <th className="px-4 py-3">Tujuan</th>
                <th className="px-4 py-3">Pesan / Keterangan</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                    <Loader2 className="mx-auto h-5 w-5 animate-spin" />
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                    Belum ada riwayat notifikasi WhatsApp.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">
                        {log.student.fullName}
                      </div>
                      <div className="text-xs text-slate-500">
                        Kelas {log.student.classroom.name}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">
                      {log.recipientPhone || "-"}
                    </td>
                    <td className="max-w-sm px-4 py-3 text-xs text-slate-600">
                      <div>{log.message}</div>
                      {log.errorMessage && (
                        <div className="mt-1 text-red-600">{log.errorMessage}</div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${BADGE[log.status]}`}
                      >
                        {log.status}
                      </span>
                      <div className="mt-1 text-[10px] text-slate-400">
                        {log.provider} · {log.attempts}x
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {log.status === "FAILED" && (
                        <button
                          type="button"
                          disabled={retryingId === log.id}
                          onClick={() => handleRetry(log.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                        >
                          {retryingId === log.id && (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          )}
                          <span>Kirim Ulang</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
