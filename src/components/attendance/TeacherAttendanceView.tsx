"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, Clock, Loader2, LogIn, LogOut } from "lucide-react";

interface TeacherRecord {
  id: string;
  userId: string;
  date: string;
  status: "HADIR" | "TERLAMBAT" | "IZIN" | "SAKIT";
  checkInAt: string | null;
  checkOutAt: string | null;
  note: string | null;
  user: { id: string; fullName: string; username: string };
}

interface Props {
  currentUserId: string;
  isGuru: boolean;
  isAdmin: boolean;
  todayDate: string;
}

const STATUS_BADGE: Record<string, string> = {
  HADIR: "bg-emerald-50 text-emerald-700",
  TERLAMBAT: "bg-amber-50 text-amber-800",
  IZIN: "bg-sky-50 text-sky-700",
  SAKIT: "bg-purple-50 text-purple-700",
};

function fmtTime(iso: string | null) {
  if (!iso) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso));
}

export function TeacherAttendanceView({
  currentUserId,
  isGuru,
  isAdmin,
  todayDate,
}: Props) {
  const [date, setDate] = useState(todayDate);
  const [records, setRecords] = useState<TeacherRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [leaveStatus, setLeaveStatus] = useState<"IZIN" | "SAKIT">("IZIN");
  const [leaveNote, setLeaveNote] = useState("");

  async function loadRecords(selectedDate: string) {
    setLoading(true);
    try {
      const res = await fetch(`/api/attendance/teachers?date=${selectedDate}`);
      const data = await res.json();
      if (res.ok) setRecords(data.records ?? []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    async function init() {
      const res = await fetch(`/api/attendance/teachers?date=${date}`);
      const data = await res.json();
      if (cancelled) return;
      if (res.ok) setRecords(data.records ?? []);
      setLoading(false);
    }
    init();
    return () => {
      cancelled = true;
    };
  }, [date]);

  const myToday = records.find(
    (r) => r.userId === currentUserId && r.date === todayDate
  );

  async function handleAction(endpoint: string, successMsg: string) {
    setError(null);
    setMessage(null);
    setActing(true);
    try {
      const res = await fetch(endpoint, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Gagal memproses absensi.");
        return;
      }
      setMessage(successMsg);
      setDate(todayDate);
      await loadRecords(todayDate);
    } finally {
      setActing(false);
    }
  }

  async function handleLeave(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setActing(true);
    try {
      const res = await fetch("/api/attendance/teachers/leave", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, status: leaveStatus, note: leaveNote }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Gagal mengajukan izin/sakit.");
        return;
      }
      setLeaveNote("");
      setMessage(`Pengajuan ${leaveStatus} berhasil dicatat.`);
      await loadRecords(date);
    } finally {
      setActing(false);
    }
  }

  async function handleAdminCorrect(record: TeacherRecord, newStatus: string) {
    const reason = window.prompt(
      `Masukkan alasan koreksi status ${record.user.fullName} menjadi ${newStatus}:`
    );
    if (!reason || reason.trim().length < 3) return;
    setError(null);
    setMessage(null);
    const res = await fetch(`/api/attendance/teachers/${record.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus, reason: reason.trim() }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Gagal mengoreksi absensi.");
      return;
    }
    setMessage("Koreksi absensi guru berhasil disimpan (tercatat di audit log).");
    await loadRecords(date);
  }

  return (
    <div className="space-y-6">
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

      {isGuru && (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-semibold text-slate-900">
              Absensi Hari Ini ({todayDate})
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Status saat ini:{" "}
              {myToday ? (
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE[myToday.status]}`}
                >
                  {myToday.status}
                </span>
              ) : (
                <span className="text-slate-500">Belum absen</span>
              )}
            </p>
            {myToday && (
              <p className="mt-2 text-xs text-slate-500">
                Masuk: {fmtTime(myToday.checkInAt)} · Pulang:{" "}
                {fmtTime(myToday.checkOutAt)}
              </p>
            )}
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                disabled={acting || Boolean(myToday)}
                onClick={() =>
                  handleAction(
                    "/api/attendance/teachers/check-in",
                    "Absen Masuk berhasil dicatat."
                  )
                }
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <LogIn className="h-4 w-4" />
                <span>Absen Masuk</span>
              </button>
              <button
                type="button"
                disabled={
                  acting ||
                  !myToday ||
                  Boolean(myToday.checkOutAt) ||
                  myToday.status === "IZIN" ||
                  myToday.status === "SAKIT"
                }
                onClick={() =>
                  handleAction(
                    "/api/attendance/teachers/check-out",
                    "Absen Pulang berhasil dicatat."
                  )
                }
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <LogOut className="h-4 w-4" />
                <span>Absen Pulang</span>
              </button>
            </div>
          </section>

          <form
            onSubmit={handleLeave}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <h2 className="text-base font-semibold text-slate-900">
              Ajukan Izin / Sakit
            </h2>
            <div className="mt-4 space-y-3">
              <div className="flex gap-2">
                {(["IZIN", "SAKIT"] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setLeaveStatus(s)}
                    className={`rounded-lg border px-4 py-2 text-xs font-semibold ${
                      leaveStatus === s
                        ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                        : "border-slate-200 text-slate-600"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <textarea
                required
                rows={2}
                placeholder="Keterangan izin atau sakit..."
                value={leaveNote}
                onChange={(e) => setLeaveNote(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
              <button
                type="submit"
                disabled={acting}
                className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
              >
                {acting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Kirim Pengajuan</span>
              </button>
            </div>
          </form>
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Clock className="h-4 w-4 text-emerald-600" />
            <span>Catatan Kehadiran Guru</span>
          </div>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Guru</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Masuk</th>
                <th className="px-4 py-3">Pulang</th>
                <th className="px-4 py-3">Catatan</th>
                {isAdmin && <th className="px-4 py-3 text-right">Koreksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td
                    colSpan={isAdmin ? 6 : 5}
                    className="px-4 py-6 text-center text-slate-500"
                  >
                    Memuat data...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td
                    colSpan={isAdmin ? 6 : 5}
                    className="px-4 py-6 text-center text-slate-500"
                  >
                    Belum ada catatan pada tanggal {date}.
                  </td>
                </tr>
              ) : (
                records.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {r.user.fullName}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE[r.status]}`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">
                      {fmtTime(r.checkInAt)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">
                      {fmtTime(r.checkOutAt)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {r.note ?? "-"}
                    </td>
                    {isAdmin && (
                      <td className="px-4 py-3 text-right">
                        <select
                          defaultValue=""
                          onChange={(e) => {
                            if (e.target.value) {
                              handleAdminCorrect(r, e.target.value);
                              e.target.value = "";
                            }
                          }}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs"
                        >
                          <option value="">Ubah...</option>
                          <option value="HADIR">HADIR</option>
                          <option value="TERLAMBAT">TERLAMBAT</option>
                          <option value="IZIN">IZIN</option>
                          <option value="SAKIT">SAKIT</option>
                        </select>
                      </td>
                    )}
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
