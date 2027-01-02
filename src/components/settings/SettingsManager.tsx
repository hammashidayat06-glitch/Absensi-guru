"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, Loader2, Plus, Trash2 } from "lucide-react";

interface SettingsData {
  schoolName: string;
  checkInTime: string;
  lateThresholdTime: string;
  checkOutTime: string;
}

interface HolidayItem {
  id: string;
  date: string;
  name: string;
}

export function SettingsManager() {
  const [settings, setSettings] = useState<SettingsData>({
    schoolName: "",
    checkInTime: "07:00",
    lateThresholdTime: "07:15",
    checkOutTime: "15:00",
  });
  const [holidays, setHolidays] = useState<HolidayItem[]>([]);
  const [newHolidayDate, setNewHolidayDate] = useState("");
  const [newHolidayName, setNewHolidayName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [addingHoliday, setAddingHoliday] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      const [sRes, hRes] = await Promise.all([
        fetch("/api/settings"),
        fetch("/api/settings/holidays"),
      ]);
      const sData = await sRes.json();
      const hData = await hRes.json();
      if (cancelled) return;
      if (sRes.ok && sData.settings) {
        setSettings({
          schoolName: sData.settings.schoolName,
          checkInTime: sData.settings.checkInTime,
          lateThresholdTime: sData.settings.lateThresholdTime,
          checkOutTime: sData.settings.checkOutTime,
        });
      }
      if (hRes.ok && Array.isArray(hData.holidays)) {
        setHolidays(hData.holidays);
      }
      setLoading(false);
    }
    init();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSaveSettings(event: FormEvent) {
    event.preventDefault();
    setMessage(null);
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Gagal menyimpan pengaturan.");
        return;
      }
      setMessage("Pengaturan sekolah berhasil disimpan.");
    } finally {
      setSaving(false);
    }
  }

  async function handleAddHoliday(event: FormEvent) {
    event.preventDefault();
    setMessage(null);
    setError(null);
    if (!newHolidayDate || !newHolidayName.trim()) {
      setError("Tanggal dan nama hari libur wajib diisi.");
      return;
    }
    setAddingHoliday(true);
    try {
      const res = await fetch("/api/settings/holidays", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: newHolidayDate,
          name: newHolidayName.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Gagal menambahkan hari libur.");
        return;
      }
      setNewHolidayDate("");
      setNewHolidayName("");
      setHolidays((prev) =>
        [...prev, data.holiday].sort((a, b) => a.date.localeCompare(b.date))
      );
      setMessage("Hari libur ditambahkan.");
    } finally {
      setAddingHoliday(false);
    }
  }

  async function handleDeleteHoliday(id: string) {
    setMessage(null);
    setError(null);
    const res = await fetch(`/api/settings/holidays/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setHolidays((prev) => prev.filter((h) => h.id !== id));
      setMessage("Hari libur dihapus.");
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
        <Loader2 className="h-4 w-4 animate-spin" />
        <span>Memuat pengaturan...</span>
      </div>
    );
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
        onSubmit={handleSaveSettings}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2 className="text-base font-semibold text-slate-900">
          Jam Sekolah & Identitas
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Nama Sekolah
            </label>
            <input
              type="text"
              value={settings.schoolName}
              onChange={(e) =>
                setSettings((s) => ({ ...s, schoolName: e.target.value }))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Jam Masuk
            </label>
            <input
              type="time"
              value={settings.checkInTime}
              onChange={(e) =>
                setSettings((s) => ({ ...s, checkInTime: e.target.value }))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Batas Terlambat
            </label>
            <input
              type="time"
              value={settings.lateThresholdTime}
              onChange={(e) =>
                setSettings((s) => ({ ...s, lateThresholdTime: e.target.value }))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Jam Pulang
            </label>
            <input
              type="time"
              value={settings.checkOutTime}
              onChange={(e) =>
                setSettings((s) => ({ ...s, checkOutTime: e.target.value }))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-70"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>Simpan Pengaturan</span>
        </button>
      </form>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">Hari Libur</h2>
        <form
          onSubmit={handleAddHoliday}
          className="mt-4 flex flex-col gap-3 sm:flex-row"
        >
          <input
            type="date"
            value={newHolidayDate}
            onChange={(e) => setNewHolidayDate(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
          />
          <input
            type="text"
            value={newHolidayName}
            onChange={(e) => setNewHolidayName(e.target.value)}
            placeholder="Contoh: Libur Semester / Hari Raya"
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
          />
          <button
            type="submit"
            disabled={addingHoliday}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-70"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah</span>
          </button>
        </form>

        <div className="mt-5 divide-y divide-slate-100">
          {holidays.length === 0 ? (
            <p className="py-4 text-sm text-slate-500">
              Belum ada hari libur yang ditambahkan.
            </p>
          ) : (
            holidays.map((h) => (
              <div
                key={h.id}
                className="flex items-center justify-between py-3 text-sm"
              >
                <div>
                  <span className="font-medium text-slate-900">{h.name}</span>
                  <span className="ml-2 text-xs text-slate-500">{h.date}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteHoliday(h.id)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  aria-label="Hapus hari libur"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
