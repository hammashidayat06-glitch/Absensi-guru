"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, Loader2, Plus } from "lucide-react";

interface TeacherOption {
  id: string;
  fullName: string;
  username: string;
  isActive: boolean;
}

interface ClassroomItem {
  id: string;
  name: string;
  gradeLevel: string;
  isActive: boolean;
  homeroomTeacher: { id: string; fullName: string; username: string } | null;
  _count: { students: number };
}

export function ClassesManager() {
  const [classes, setClasses] = useState<ClassroomItem[]>([]);
  const [teachers, setTeachers] = useState<TeacherOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [gradeLevel, setGradeLevel] = useState("7");
  const [homeroomTeacherId, setHomeroomTeacherId] = useState("");

  async function loadAll() {
    setLoading(true);
    try {
      const [cRes, tRes] = await Promise.all([
        fetch("/api/master/classes"),
        fetch("/api/master/teachers"),
      ]);
      const cData = await cRes.json();
      const tData = await tRes.json();
      if (cRes.ok) setClasses(cData.classes ?? []);
      if (tRes.ok)
        setTeachers((tData.teachers ?? []).filter((t: TeacherOption) => t.isActive));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    async function init() {
      const [cRes, tRes] = await Promise.all([
        fetch("/api/master/classes"),
        fetch("/api/master/teachers"),
      ]);
      const cData = await cRes.json();
      const tData = await tRes.json();
      if (cancelled) return;
      if (cRes.ok) setClasses(cData.classes ?? []);
      if (tRes.ok)
        setTeachers((tData.teachers ?? []).filter((t: TeacherOption) => t.isActive));
      setLoading(false);
    }
    init();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/master/classes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          gradeLevel,
          homeroomTeacherId: homeroomTeacherId || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Gagal menambah kelas.");
        return;
      }
      setName("");
      setHomeroomTeacherId("");
      setMessage(`Kelas ${data.classroom.name} berhasil ditambahkan.`);
      await loadAll();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAssignHomeroom(classId: string, teacherId: string) {
    setError(null);
    setMessage(null);
    const res = await fetch(`/api/master/classes/${classId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ homeroomTeacherId: teacherId || null }),
    });
    if (res.ok) {
      setMessage("Wali kelas diperbarui.");
      await loadAll();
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

      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2 className="text-base font-semibold text-slate-900">Tambah Kelas</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          <input
            type="text"
            required
            placeholder="Nama kelas (mis. 7C)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
          />
          <input
            type="text"
            required
            placeholder="Tingkat (mis. 7)"
            value={gradeLevel}
            onChange={(e) => setGradeLevel(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
          />
          <select
            value={homeroomTeacherId}
            onChange={(e) => setHomeroomTeacherId(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
          >
            <option value="">-- Pilih Wali Kelas --</option>
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.fullName}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-70"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            <span>Tambah</span>
          </button>
        </div>
      </form>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Kelas</th>
                <th className="px-4 py-3">Tingkat</th>
                <th className="px-4 py-3">Jumlah Siswa Aktif</th>
                <th className="px-4 py-3">Wali Kelas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-slate-500">
                    Memuat data kelas...
                  </td>
                </tr>
              ) : classes.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-slate-500">
                    Belum ada kelas terdaftar.
                  </td>
                </tr>
              ) : (
                classes.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3 font-semibold text-slate-900">{c.name}</td>
                    <td className="px-4 py-3 text-slate-600">{c.gradeLevel}</td>
                    <td className="px-4 py-3 text-slate-600">{c._count.students} siswa</td>
                    <td className="px-4 py-3">
                      <select
                        value={c.homeroomTeacher?.id ?? ""}
                        onChange={(e) => handleAssignHomeroom(c.id, e.target.value)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-emerald-600 focus:outline-none"
                      >
                        <option value="">-- Belum ditentukan --</option>
                        {teachers.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.fullName}
                          </option>
                        ))}
                      </select>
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
