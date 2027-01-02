"use client";

import { useEffect, useState } from "react";
import { Download, Loader2 } from "lucide-react";

interface Props {
  canViewTeachers: boolean;
  todayDate: string;
  currentMonth: string;
}

interface ReportRow {
  nis?: string;
  username?: string;
  fullName: string;
  className?: string;
  hadir: number;
  terlambat: number;
  izin: number;
  sakit: number;
  alpa?: number;
  status?: string;
  checkInTime?: string;
  checkOutTime?: string;
}

export function ReportsView({
  canViewTeachers,
  todayDate,
  currentMonth,
}: Props) {
  const [type, setType] = useState<"students" | "teachers">("students");
  const [mode, setMode] = useState<"daily" | "monthly">("monthly");
  const [dateValue, setDateValue] = useState(currentMonth);
  const [classes, setClasses] = useState<{ id: string; name: string }[]>([]);
  const [classroomId, setClassroomId] = useState("");
  const [rows, setRows] = useState<ReportRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/master/classes")
      .then((r) => r.json())
      .then((d) => setClasses(d.classes ?? []))
      .catch(() => null);
  }, []);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const qs = new URLSearchParams({ mode, date: dateValue });
        if (type === "students" && classroomId) {
          qs.set("classroomId", classroomId);
        }
        const endpoint =
          type === "students" ? "/api/reports/students" : "/api/reports/teachers";
        const res = await fetch(`${endpoint}?${qs.toString()}`);
        const data = await res.json();
        if (res.ok) setRows(data.rows ?? []);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [type, mode, dateValue, classroomId]);

  function handleModeChange(nextMode: "daily" | "monthly") {
    setMode(nextMode);
    setDateValue(nextMode === "daily" ? todayDate : currentMonth);
  }

  const exportParams = new URLSearchParams({
    type,
    mode,
    date: dateValue,
  });
  if (type === "students" && classroomId) {
    exportParams.set("classroomId", classroomId);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-slate-200 p-0.5">
            <button
              type="button"
              onClick={() => setType("students")}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                type === "students"
                  ? "bg-emerald-600 text-white"
                  : "text-slate-600"
              }`}
            >
              Siswa
            </button>
            {canViewTeachers && (
              <button
                type="button"
                onClick={() => setType("teachers")}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                  type === "teachers"
                    ? "bg-emerald-600 text-white"
                    : "text-slate-600"
                }`}
              >
                Guru
              </button>
            )}
          </div>

          <select
            value={mode}
            onChange={(e) =>
              handleModeChange(e.target.value as "daily" | "monthly")
            }
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          >
            <option value="daily">Harian</option>
            <option value="monthly">Bulanan</option>
          </select>

          <input
            type={mode === "daily" ? "date" : "month"}
            value={dateValue}
            onChange={(e) => setDateValue(e.target.value)}
            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
          />

          {type === "students" && (
            <select
              value={classroomId}
              onChange={(e) => setClassroomId(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="">Semua Kelas</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  Kelas {c.name}
                </option>
              ))}
            </select>
          )}
        </div>

        <a
          href={`/api/reports/export?${exportParams.toString()}`}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Unduh Excel (.xlsx)</span>
        </a>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">
                  {type === "students" ? "Nama Siswa" : "Nama Guru"}
                </th>
                {type === "students" && <th className="px-4 py-3">Kelas</th>}
                {mode === "daily" ? (
                  <>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Masuk</th>
                    {type === "teachers" && <th className="px-4 py-3">Pulang</th>}
                  </>
                ) : (
                  <>
                    <th className="px-4 py-3 text-center">Hadir</th>
                    <th className="px-4 py-3 text-center">Terlambat</th>
                    <th className="px-4 py-3 text-center">Izin</th>
                    <th className="px-4 py-3 text-center">Sakit</th>
                    {type === "students" && (
                      <th className="px-4 py-3 text-center">Alpa</th>
                    )}
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-slate-500">
                    <Loader2 className="mx-auto h-5 w-5 animate-spin" />
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-slate-500">
                    Tidak ada data laporan untuk filter ini.
                  </td>
                </tr>
              ) : (
                rows.map((r, idx) => (
                  <tr key={idx}>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{r.fullName}</div>
                      <div className="font-mono text-xs text-slate-400">
                        {type === "students" ? r.nis : `@${r.username}`}
                      </div>
                    </td>
                    {type === "students" && (
                      <td className="px-4 py-3 text-slate-600">{r.className}</td>
                    )}
                    {mode === "daily" ? (
                      <>
                        <td className="px-4 py-3 text-xs font-semibold text-slate-700">
                          {r.status ?? "-"}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-600">
                          {r.checkInTime ?? "-"}
                        </td>
                        {type === "teachers" && (
                          <td className="px-4 py-3 font-mono text-xs text-slate-600">
                            {r.checkOutTime ?? "-"}
                          </td>
                        )}
                      </>
                    ) : (
                      <>
                        <td className="px-4 py-3 text-center font-medium text-emerald-700">
                          {r.hadir}
                        </td>
                        <td className="px-4 py-3 text-center font-medium text-amber-700">
                          {r.terlambat}
                        </td>
                        <td className="px-4 py-3 text-center text-sky-700">
                          {r.izin}
                        </td>
                        <td className="px-4 py-3 text-center text-purple-700">
                          {r.sakit}
                        </td>
                        {type === "students" && (
                          <td className="px-4 py-3 text-center text-red-600">
                            {r.alpa ?? 0}
                          </td>
                        )}
                      </>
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
