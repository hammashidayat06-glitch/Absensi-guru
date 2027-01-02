"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Html5Qrcode } from "html5-qrcode";
import {
  AlertCircle,
  Camera,
  CameraOff,
  CheckCircle2,
  Loader2,
  QrCode,
} from "lucide-react";

interface ScanResult {
  duplicate?: boolean;
  message: string;
  student?: { nis: string; fullName: string; className: string };
  attendance?: { status: string; checkInTime: string | null };
  whatsappStatus?: string | null;
  error?: boolean;
}

export function QrScannerView() {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lastScannedRef = useRef<{ code: string; at: number }>({ code: "", at: 0 });
  const [cameraActive, setCameraActive] = useState(false);
  const [manualCode, setManualCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [history, setHistory] = useState<ScanResult[]>([]);

  const submitCode = useCallback(async (rawCode: string) => {
    const code = rawCode.trim();
    if (!code) return;

    const now = Date.now();
    if (
      lastScannedRef.current.code === code &&
      now - lastScannedRef.current.at < 3000
    ) {
      return;
    }
    lastScannedRef.current = { code, at: now };

    setSubmitting(true);
    try {
      const res = await fetch("/api/attendance/students/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = await res.json();
      if (!res.ok) {
        const errResult: ScanResult = {
          error: true,
          message: data.error ?? "Gagal memproses kartu QR.",
        };
        setResult(errResult);
        return;
      }
      const okResult: ScanResult = {
        duplicate: data.duplicate,
        message: data.message,
        student: data.student,
        attendance: data.attendance,
        whatsappStatus: data.whatsappStatus,
      };
      setResult(okResult);
      setHistory((prev) => [okResult, ...prev].slice(0, 12));
    } finally {
      setSubmitting(false);
    }
  }, []);

  async function startCamera() {
    setResult(null);
    try {
      const scanner = new Html5Qrcode("qr-reader-region");
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decodedText) => {
          submitCode(decodedText);
        },
        () => {}
      );
      setCameraActive(true);
    } catch {
      setResult({
        error: true,
        message:
          "Kamera tidak dapat diakses. Gunakan izin kamera browser atau masukkan kode/NIS secara manual.",
      });
    }
  }

  async function stopCamera() {
    const scanner = scannerRef.current;
    if (scanner) {
      await scanner.stop().catch(() => null);
      scanner.clear();
      scannerRef.current = null;
    }
    setCameraActive(false);
  }

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => null);
      }
    };
  }, []);

  async function handleManualSubmit(event: FormEvent) {
    event.preventDefault();
    if (!manualCode.trim()) return;
    await submitCode(manualCode);
    setManualCode("");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            Kamera Gerbang
          </h2>
          {cameraActive ? (
            <button
              type="button"
              onClick={stopCamera}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700"
            >
              <CameraOff className="h-4 w-4" />
              <span>Matikan Kamera</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={startCamera}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <Camera className="h-4 w-4" />
              <span>Aktifkan Kamera</span>
            </button>
          )}
        </div>

        <div
          id="qr-reader-region"
          className="min-h-[260px] w-full overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-slate-50"
        />

        <form onSubmit={handleManualSubmit} className="flex gap-2">
          <input
            type="text"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            placeholder="Fallback: masukkan token QR atau NIS"
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
          />
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <QrCode className="h-4 w-4" />
            )}
            <span>Catat</span>
          </button>
        </form>
      </section>

      <section className="space-y-4">
        {result && (
          <div
            role="status"
            className={`rounded-2xl border p-5 shadow-sm ${
              result.error
                ? "border-red-200 bg-red-50 text-red-800"
                : result.duplicate
                  ? "border-amber-200 bg-amber-50 text-amber-900"
                  : "border-emerald-200 bg-emerald-50 text-emerald-900"
            }`}
          >
            <div className="flex items-start gap-3">
              {result.error ? (
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
              )}
              <div>
                <p className="font-semibold">{result.message}</p>
                {result.whatsappStatus && (
                  <p className="mt-1 text-xs opacity-80">
                    Status Notifikasi WA: {result.whatsappStatus}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-900">
            Riwayat Scan Terakhir
          </h3>
          {history.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500">
              Belum ada kartu yang dipindai di sesi ini.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100 text-sm">
              {history.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-center justify-between py-2.5"
                >
                  <div>
                    <p className="font-medium text-slate-900">
                      {item.student?.fullName}
                    </p>
                    <p className="text-xs text-slate-500">
                      Kelas {item.student?.className} ·{" "}
                      {item.attendance?.checkInTime ?? "-"}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      item.duplicate
                        ? "bg-amber-100 text-amber-800"
                        : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    {item.duplicate ? "Sudah absen" : item.attendance?.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
