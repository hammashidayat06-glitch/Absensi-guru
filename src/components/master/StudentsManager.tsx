"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Loader2,
  Plus,
  Upload,
} from "lucide-react";

interface ClassroomOption {
  id: string;
  name: string;
}

interface StudentItem {
  id: string;
  nis: string;
  fullName: string;
  qrToken: string;
  parentName: string | null;
  parentPhone: string | null;
  parentConsent: boolean;
  isActive: boolean;
  classroom: { id: string; name: string };
}

export function StudentsManager() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [classes, setClasses] = useState<ClassroomOption[]>([]);
  const [filterClassId, setFilterClassId] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [nis, setNis] = useState("");
  const [fullName, setFullName] = useState("");
  const [classroomId, setClassroomId] = useState("");
  const [parentName, setParentName] = useState("");
  const [parentPhone, setParentPhone] = useState("");
  const [parentConsent, setParentConsent] = useState(false);

  async function loadAll(selectedClass?: string) {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ includeInactive: "true" });
      if (selectedClass) qs.set("classroomId", selectedClass);

      const [sRes, cRes] = await Promise.all([
        fetch(`/api/master/students?${qs.toString()}`),
        fetch("/api/master/classes"),
      ]);
      const sData = await sRes.json();
      const cData = await cRes.json();
      if (sRes.ok) setStudents(sData.students ?? []);
      if (cRes.ok) {
        const list = cData.classes ?? [];
        setClasses(list);
        if (!classroomId && list[0]) {
          setClassroomId(list[0].id);
        }
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    async function init() {
      const qs = new URLSearchParams({ includeInactive: "true" });
      if (filterClassId) qs.set("classroomId", filterClassId);
      const [sRes, cRes] = await Promise.all([
        fetch(`/api/master/students?${qs.toString()}`),
        fetch("/api/master/classes"),
      ]);
      const sData = await sRes.json();
      const cData = await cRes.json();
      if (cancelled) return;
      if (sRes.ok) setStudents(sData.students ?? []);
      if (cRes.ok) {
        const list = cData.classes ?? [];
        setClasses(list);
        setClassroomId((prev) => prev || list[0]?.id || "");
      }
      setLoading(false);
    }
    init();
    return () => {
      cancelled = true;
    };
  }, [filterClassId]);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/master/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nis,
          fullName,
          classroomId,
          parentName,
          parentPhone,
          parentConsent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Gagal menambah siswa.");
        return;
      }
      setNis("");
      setFullName("");
      setParentName("");
      setParentPhone("");
      setParentConsent(false);
      setMessage(`Siswa ${data.student.fullName} berhasil ditambahkan.`);
      await loadAll(filterClassId || undefined);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleActive(student: StudentItem) {
    const res = await fetch(`/api/master/students/${student.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !student.isActive }),
    });
    if (res.ok) {
      setMessage(
        `${student.fullName} ${!student.isActive ? "diaktifkan" : "dinonaktifkan"}.`
      );
      await loadAll(filterClassId || undefined);
    }
  }

  async function handleToggleConsent(student: StudentItem) {
    const res = await fetch(`/api/master/students/${student.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ parentConsent: !student.parentConsent }),
    });
    if (res.ok) {
      await loadAll(filterClassId || undefined);
    }
  }

  async function handleImportFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(null);
    setMessage(null);
    setImporting(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/master/students/import", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Gagal mengimpor Excel.");
        return;
      }
      setMessage(
        `Impor selesai: ${data.importedCount} baru, ${data.updatedCount} diperbarui${
          data.errors?.length ? `, ${data.errors.length} baris gagal.` : "."
        }`
      );
      await loadAll(filterClassId || undefined);
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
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

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="text-sm text-slate-600">
          <span className="font-semibold text-slate-900">Impor Massal Excel</span>
          {" — "}Gunakan template resmi agar kolom sesuai.
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              window.location.href = "/api/master/students/template";
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Unduh Template</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            disabled={importing}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {importing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="h-3.5 w-3.5" />
            )}
            <span>Impor Excel (.xlsx)</span>
          </button>
        </div>
      </div>

      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2 className="text-base font-semibold text-slate-900">Tambah Siswa</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <input
            type="text"
            required
            placeholder="NIS"
            value={nis}
            onChange={(e) => setNis(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
          />
          <input
            type="text"
            required
            placeholder="Nama lengkap siswa"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
          />
          <select
            required
            value={classroomId}
            onChange={(e) => setClassroomId(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
          >
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                Kelas {c.name}
              </option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Nama orang tua/wali"
            value={parentName}
            onChange={(e) => setParentName(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
          />
          <input
            type="text"
            placeholder="No WA (mis. 081234567890)"
            value={parentPhone}
            onChange={(e) => setParentPhone(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
          />
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={parentConsent}
              onChange={(e) => setParentConsent(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
            />
            <span>Persetujuan WA orang tua</span>
          </label>
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-70"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          <span>Tambah Siswa</span>
        </button>
      </form>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
          <p className="text-sm font-semibold text-slate-900">
            Daftar Siswa ({students.length})
          </p>
          <select
            value={filterClassId}
            onChange={(e) => setFilterClassId(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          >
            <option value="">Semua Kelas</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                Kelas {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">NIS</th>
                <th className="px-4 py-3">Nama Siswa</th>
                <th className="px-4 py-3">Kelas</th>
                <th className="px-4 py-3">Orang Tua & WA</th>
                <th className="px-4 py-3">Persetujuan WA</th>
                <th className="px-4 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                    Memuat data siswa...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                    Belum ada data siswa.
                  </td>
                </tr>
              ) : (
                students.map((s) => (
                  <tr key={s.id} className={!s.isActive ? "bg-slate-50/70 opacity-70" : ""}>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">
                      {s.nis}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {s.fullName}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{s.classroom.name}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <div>{s.parentName ?? "-"}</div>
                      <div className="font-mono text-slate-500">
                        {s.parentPhone ?? "-"}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleToggleConsent(s)}
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          s.parentConsent
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {s.parentConsent ? "Disetujui" : "Belum"}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(s)}
                        className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        {s.isActive ? "Nonaktifkan" : "Aktifkan"}
                      </button>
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
