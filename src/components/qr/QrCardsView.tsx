"use client";

import { useEffect, useState } from "react";
import { Loader2, Printer } from "lucide-react";

interface QrCardStudent {
  id: string;
  nis: string;
  fullName: string;
  qrToken: string;
  classroom: { id: string; name: string };
}

export function QrCardsView({ schoolName }: { schoolName: string }) {
  const [students, setStudents] = useState<QrCardStudent[]>([]);
  const [classes, setClasses] = useState<{ id: string; name: string }[]>([]);
  const [selectedClass, setSelectedClass] = useState("");
  const [qrMap, setQrMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const qs = selectedClass ? `?classroomId=${selectedClass}` : "";
        const [sRes, cRes] = await Promise.all([
          fetch(`/api/master/students${qs}`),
          fetch("/api/master/classes"),
        ]);
        const sData = await sRes.json();
        const cData = await cRes.json();
        const studentList: QrCardStudent[] = sData.students ?? [];
        setStudents(studentList);
        if (cRes.ok) setClasses(cData.classes ?? []);

        const entries = await Promise.all(
          studentList.map(async (s) => {
            const qrRes = await fetch(`/api/students/${s.id}/qr`);
            const qrData = await qrRes.json().catch(() => ({}));
            return [s.id, qrData.dataUrl ?? ""] as const;
          })
        );
        setQrMap(Object.fromEntries(entries));
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [selectedClass]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm print:hidden">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-slate-700">Filter Kelas:</label>
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
          >
            <option value="">Semua Kelas</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                Kelas {c.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          disabled={loading || students.length === 0}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
        >
          <Printer className="h-4 w-4" />
          <span>Cetak Kartu QR</span>
        </button>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Membuat kartu QR siswa...</span>
        </div>
      ) : students.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
          Tidak ada siswa aktif untuk dicetak.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-2 print:gap-3">
          {students.map((s) => (
            <div
              key={s.id}
              className="flex flex-col items-center rounded-2xl border-2 border-slate-300 bg-white p-4 text-center break-inside-avoid"
            >
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                {schoolName}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">Kartu Absensi Siswa</p>
              {qrMap[s.id] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={qrMap[s.id]}
                  alt={`QR ${s.fullName}`}
                  className="my-3 h-36 w-36 rounded-lg border border-slate-200"
                />
              ) : (
                <div className="my-3 flex h-36 w-36 items-center justify-center rounded-lg border border-slate-200 text-xs text-slate-400">
                  QR gagal dimuat
                </div>
              )}
              <p className="text-sm font-bold text-slate-900">{s.fullName}</p>
              <p className="text-xs text-slate-600">
                Kelas {s.classroom.name} · NIS {s.nis}
              </p>
              <p className="mt-1 font-mono text-[10px] text-slate-400">
                {s.qrToken}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
