"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, Loader2, Plus } from "lucide-react";
import { ALL_ROLES, ROLE_BADGE_STYLES, ROLE_LABELS } from "@/lib/auth/rbac";
import type { UserRole } from "@/lib/auth/types";

interface TeacherItem {
  id: string;
  username: string;
  email: string | null;
  fullName: string;
  isActive: boolean;
  roles: UserRole[];
}

export function TeachersManager() {
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [roles, setRoles] = useState<UserRole[]>(["GURU"]);

  async function loadTeachers() {
    setLoading(true);
    try {
      const res = await fetch("/api/master/teachers");
      const data = await res.json();
      if (res.ok) setTeachers(data.teachers ?? []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    async function init() {
      const res = await fetch("/api/master/teachers");
      const data = await res.json();
      if (cancelled) return;
      if (res.ok) setTeachers(data.teachers ?? []);
      setLoading(false);
    }
    init();
    return () => {
      cancelled = true;
    };
  }, []);

  function toggleRole(role: UserRole) {
    setRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  }

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    if (roles.length === 0) {
      setError("Pilih minimal satu peran.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/master/teachers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, fullName, password, roles }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Gagal menambah akun guru.");
        return;
      }
      setUsername("");
      setEmail("");
      setFullName("");
      setPassword("");
      setRoles(["GURU"]);
      setMessage(`Akun ${data.teacher.username} berhasil ditambahkan.`);
      await loadTeachers();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleActive(teacher: TeacherItem) {
    setError(null);
    setMessage(null);
    const res = await fetch(`/api/master/teachers/${teacher.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !teacher.isActive }),
    });
    if (res.ok) {
      setMessage(
        `Akun ${teacher.username} ${!teacher.isActive ? "diaktifkan" : "dinonaktifkan"}.`
      );
      await loadTeachers();
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Gagal mengubah status akun.");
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
        <h2 className="text-base font-semibold text-slate-900">
          Tambah Akun Guru / Staf
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <input
            type="text"
            required
            placeholder="Nama lengkap (mis. Budi Santoso, S.Pd.)"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
          />
          <input
            type="text"
            required
            placeholder="Username (mis. budi.s)"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
          />
          <input
            type="email"
            placeholder="Email (opsional)"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
          />
          <input
            type="password"
            required
            placeholder="Kata sandi awal (min. 8 karakter)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
          />
        </div>

        <div className="mt-4">
          <p className="mb-2 text-xs font-medium text-slate-600">
            Pilih Peran (boleh lebih dari satu)
          </p>
          <div className="flex flex-wrap gap-2">
            {ALL_ROLES.map((role) => (
              <label
                key={role}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                  roles.includes(role)
                    ? ROLE_BADGE_STYLES[role]
                    : "border-slate-200 bg-white text-slate-500"
                }`}
              >
                <input
                  type="checkbox"
                  checked={roles.includes(role)}
                  onChange={() => toggleRole(role)}
                  className="sr-only"
                />
                <span>{ROLE_LABELS[role]}</span>
              </label>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-70"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          <span>Tambah Akun</span>
        </button>
      </form>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Nama</th>
                <th className="px-4 py-3">Username / Email</th>
                <th className="px-4 py-3">Peran</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                    Memuat data guru...
                  </td>
                </tr>
              ) : (
                teachers.map((t) => (
                  <tr key={t.id} className={!t.isActive ? "bg-slate-50/70 opacity-70" : ""}>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {t.fullName}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      <div>@{t.username}</div>
                      {t.email && <div className="text-xs text-slate-400">{t.email}</div>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {t.roles.map((role) => (
                          <span
                            key={role}
                            className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${ROLE_BADGE_STYLES[role]}`}
                          >
                            {ROLE_LABELS[role]}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          t.isActive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {t.isActive ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(t)}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        {t.isActive ? "Nonaktifkan" : "Aktifkan"}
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
