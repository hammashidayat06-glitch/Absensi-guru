"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";

type StudentStatus = "HADIR" | "TERLAMBAT" | "IZIN" | "SAKIT" | "ALPA";

interface StudentRow {
  studentId: string;
  nis: string;
  fullName: string;
  classroom: { id: string; name: string };
  parentConsent: boolean;
  attendance: {
    id: string;
    status: StudentStatus;
    checkInAt: string | null;
    source: string;
    note: string | null;
    whatsappStatus: string | null;
  } | null;
}

const STATUSES: StudentStatus[] = ["HADIR", "TERLAMBAT", "IZIN", "SAKIT", "ALPA"];

const STATUS_STYLE: Record<StudentStatus, string> = {
  HADIR: "bg-emerald-600 text-white border-emerald-600",
  TERLAMBAT: "bg-amber-500 text-white border-amber-500",
  IZIN: "bg-sky-600 text-white border-sky-600",
  SAKIT: "bg-purple-600 text-white border-purple-600",
  ALPA: "bg-red-600 text-white border-red-600",
};

export function StudentAttendanceView({ todayDate }: { todayDate: string }) {
  const [date, setDate] = useState(todayDate);
  const [classes, setClasses] = useState<{ id: string; name: string }[]>([]);
  const [classroomId, setClassroomId] = useState("");
  const [rows, setRows] = useState<StudentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function loadAll(selectedDate: string, selectedClass: string) {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ date: selectedDate });
      if (selectedClass) qs.set("classroomId", selectedClass);

      const [cRes, aRes] = await Promise.all([
        fetch("/api/master/classes"),
        fetch(`/api/attendance/students?${qs.toString()}`),
      ]);
      const cData = await cRes.json();
      const aData = await aRes.json();
      if (cRes.ok) setClasses(cData.classes ?? []);
      if (aRes.ok) setRows(aData.rows ?? []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    async function init() {
      const qs = new URLSearchParams({ date });
      if (classroomId) qs.set("classroomId", classroomId);
      const [cRes, aRes] = await Promise.all([
        fetch("/api/master/classes"),
        fetch(`/api/attendance/students?${qs.toString()}`),
      ]);
      const cData = await cRes.json();
      const aData = await aRes.json();
      if (cancelled) return;
      if (cRes.ok) setClasses(cData.classes ?? []);
      if (aRes.ok) setRows(aData.rows ?? []);
      setLoading(false);
    }
    init();
    return () => {
      cancelled = true;
    };
  }, [date, classroomId]);

  async function handleSetStatus(row: StudentRow, status: StudentStatus) {
    setError(null);
    setMessage(null);
    let reason: string | undefined;
    if (row.attendance && row.attendance.status !== status) {
      const input = window.prompt(
        `Alasan koreksi status ${row.fullName} dari ${row.attendance.status} ke ${status}:`
      );
      if (input === null) return;
      reason = input.trim() || "Koreksi absensi kelas";
    }

    setSavingId(row.studentId);
    try {
      const res = await fetch("/api/attendance/students/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: row.studentId,
          date,
          status,
          reason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Gagal menyimpan absensi.");
        return;
      }
      setMessage(
        `${row.fullName} tercatat ${status}${
          data.whatsappStatus ? ` (WA: ${data.whatsappStatus})` : ""
        }.`
      );
      await loadAll(date, classroomId);
    } finally {
      setSavingId(null);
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

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
        />
        <select
          value={classroomId}
          onChange={(e) => setClassroomId(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
        >
          <option value="">Semua Kelas Tersedia</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              Kelas {c.name}
            </option>
          ))}
        </select>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Siswa</th>
                <th className="px-4 py-3">Kelas</th>
                <th className="px-4 py-3">Status Kehadiran</th>
                <th className="px-4 py-3">WA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-slate-500">
                    <Loader2 className="mx-auto h-5 w-5 animate-spin" />
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-slate-500">
                    Tidak ada siswa yang bisa ditampilkan untuk akun Anda.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.studentId}>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">
                        {row.fullName}
                      </div>
                      <div className="font-mono text-xs text-slate-400">
                        {row.nis}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {row.classroom.name}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {STATUSES.map((st) => {
                          const active = row.attendance?.status === st;
                          return (
                            <button
                              key={st}
                              type="button"
                              disabled={savingId === row.studentId}
                              onClick={() => handleSetStatus(row, st)}
                              className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                                active
                                  ? STATUS_STYLE[st]
                                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                              }`}
                            >
                              {st}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {row.attendance?.whatsappStatus ?? "-"}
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
