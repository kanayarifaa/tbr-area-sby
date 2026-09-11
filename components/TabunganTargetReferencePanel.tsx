"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ADMIN_PASSWORD_HEADER } from "@/lib/daily-report-admin-auth";
import { getWIBDate } from "@/lib/wib";

type RefMeta = {
  id: string;
  period: string;
  periodLabel: string;
  originalFilename: string;
  rowCount: number;
  weekNumbers: number[];
  uploadedAt: string;
  isActive: boolean;
  lastUpdatedLabel: string;
  statusLabel: string;
};

type Props = {
  password: string;
};

function currentPeriodDefault(): string {
  return getWIBDate().slice(0, 7);
}

export function TabunganTargetReferencePanel({ password }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [period, setPeriod] = useState(currentPeriodDefault);
  const [active, setActive] = useState<RefMeta | null>(null);
  const [history, setHistory] = useState<RefMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/daily-report/tabungan-target-reference?period=${encodeURIComponent(period)}`,
        { headers: { [ADMIN_PASSWORD_HEADER]: password } },
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal memuat Target Reference.");
      }
      setActive(data.active ?? null);
      setHistory(Array.isArray(data.history) ? data.history : []);
    } catch (e) {
      setActive(null);
      setHistory([]);
      setError(e instanceof Error ? e.message : "Gagal memuat Target Reference.");
    } finally {
      setLoading(false);
    }
  }, [password, period]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function onUpload(file: File | null) {
    if (!file) return;
    setUploading(true);
    setError(null);
    setMessage(null);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("period", period);
      const res = await fetch("/api/daily-report/tabungan-target-reference", {
        method: "POST",
        headers: { [ADMIN_PASSWORD_HEADER]: password },
        body: form,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Upload gagal.");
      }
      setActive(data.active ?? null);
      setMessage(data.message || "Target berhasil diaktifkan.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload gagal.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <section className="rounded-[24px] bg-white p-6 shadow-[0_10px_40px_rgba(0,61,121,0.08)] sm:p-8">
      <p className="text-[11px] font-semibold tracking-[0.16em] text-[#4eb0e5] uppercase">
        Tabungan Target Reference
      </p>
      <h2 className="mt-2 font-[family-name:var(--font-display)] text-xl font-semibold text-[#1c2b3a]">
        Monthly Target Upload
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-[#7a8a99]">
        Upload file Target bulanan (DTD / Week / MTD) yang dipakai Dashboard
        Activity Tabungan. Target disimpan per periode bulan.
      </p>

      <label className="mt-5 block text-xs font-semibold tracking-wide text-[#7a8a99] uppercase">
        Period
        <input
          type="month"
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          className="mt-1 w-full max-w-xs rounded-xl border border-[#d9e2f3] bg-white px-3 py-2 text-sm font-semibold normal-case tracking-normal text-[#1c2b3a]"
        />
      </label>

      {loading ? (
        <p className="mt-5 text-sm text-[#7a8a99]">Memuat status Target…</p>
      ) : (
        <div className="mt-5 rounded-2xl bg-[#f5f8fc] p-4">
          <dl className="grid gap-3 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs font-semibold tracking-wide text-[#7a8a99] uppercase">
                Current File
              </dt>
              <dd className="mt-1 font-semibold text-[#1c2b3a]">
                {active?.originalFilename || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold tracking-wide text-[#7a8a99] uppercase">
                Last Updated
              </dt>
              <dd className="mt-1 font-semibold text-[#1c2b3a]">
                {active?.lastUpdatedLabel || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold tracking-wide text-[#7a8a99] uppercase">
                Status
              </dt>
              <dd className="mt-1 font-semibold text-[#1c2b3a]">
                {active ? "Active" : "Belum tersedia"}
              </dd>
            </div>
          </dl>
          {active ? (
            <p className="mt-3 text-xs text-[#7a8a99]">
              {active.periodLabel} · {active.rowCount} cabang · Week{" "}
              {active.weekNumbers.join(", ") || "—"}
            </p>
          ) : (
            <p className="mt-3 text-sm text-[#9b1c1c]">
              Target Reference Tabungan untuk periode ini belum tersedia.
            </p>
          )}
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
          className="hidden"
          onChange={(e) => void onUpload(e.target.files?.[0] || null)}
        />
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="rounded-full bg-[#007dff] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#006ae0] disabled:opacity-50"
        >
          {uploading
            ? "Uploading…"
            : active
              ? "Upload / Replace Target"
              : "Upload New Target Reference"}
        </button>
      </div>

      {message && (
        <p className="mt-4 rounded-2xl bg-[#eef7ff] px-4 py-3 text-sm text-[#003d79]">
          {message}
        </p>
      )}
      {error && (
        <p className="mt-4 rounded-2xl bg-[#fff1f1] px-4 py-3 text-sm text-[#9b1c1c]">
          {error}
        </p>
      )}

      {history.length > 0 && (
        <div className="mt-6">
          <p className="text-xs font-semibold tracking-wide text-[#7a8a99] uppercase">
            Previous Periods
          </p>
          <ul className="mt-2 divide-y divide-[#e4e9ef] text-sm">
            {history.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 py-2"
              >
                <span className="min-w-0 truncate text-[#1c2b3a]">
                  {item.periodLabel}
                  <span className="text-[#7a8a99]">
                    {" "}
                    · {item.lastUpdatedLabel} · {item.originalFilename}
                  </span>
                </span>
                <span
                  className={`shrink-0 text-xs font-semibold ${
                    item.isActive && item.period === period
                      ? "text-[#007dff]"
                      : "text-[#7a8a99]"
                  }`}
                >
                  {item.isActive && item.period === period
                    ? "Active"
                    : item.isActive
                      ? "Active (other)"
                      : "Previous"}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
