"use client";

import type { FormEvent, ReactNode } from "react";
import { useEffect, useState } from "react";
import {
  ADMIN_PASSWORD_HEADER,
  ADMIN_USERNAME_HEADER,
  clearStoredAdminPassword,
  getStoredAdminUsername,
  getStoredAdminPassword,
  setStoredAdminUsername,
  setStoredAdminPassword,
} from "@/lib/daily-report-admin-auth";

type InternalPasswordGateProps = {
  title: string;
  children: ReactNode;
};

async function checkCredentials(
  username: string,
  password: string,
): Promise<void> {
  const response = await fetch("/api/internal-access", {
    method: "POST",
    headers: {
      [ADMIN_USERNAME_HEADER]: username,
      [ADMIN_PASSWORD_HEADER]: password,
    },
  });
  const data = (await response.json()) as { error?: string };

  if (!response.ok) {
    throw new Error(data.error || "Password salah.");
  }

}

export function InternalPasswordGate({
  title,
  children,
}: InternalPasswordGateProps) {
  const [authenticated, setAuthenticated] = useState(false);
  const [checking, setChecking] = useState(true);
  const [usernameInput, setUsernameInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const storedUsername = getStoredAdminUsername();
    const stored = getStoredAdminPassword();
    const timer = window.setTimeout(() => {
      if (!storedUsername || !stored) {
        setChecking(false);
        return;
      }

      void checkCredentials(storedUsername, stored)
        .then(() => {
          setAuthenticated(true);
        })
        .catch(() => {
          clearStoredAdminPassword();
        })
        .finally(() => {
          setChecking(false);
        });
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const username = usernameInput.trim();
    const password = passwordInput.trim();

    if (!username || !password) {
      setError("Masukkan username dan password internal.");
      return;
    }

    setChecking(true);
    setError(null);
    try {
      await checkCredentials(username, password);
      setStoredAdminUsername(username);
      setStoredAdminPassword(password);
      setAuthenticated(true);
      setUsernameInput("");
      setPasswordInput("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Password salah.");
    } finally {
      setChecking(false);
    }
  }

  if (checking) {
    return (
      <section className="mx-auto w-full max-w-md rounded-[24px] bg-white p-8 text-center text-sm text-[#7a8a99] shadow-[0_10px_40px_rgba(0,61,121,0.08)]">
        Memeriksa akses…
      </section>
    );
  }

  if (!authenticated) {
    return (
      <section className="mx-auto w-full max-w-md rounded-[24px] bg-white p-8 shadow-[0_10px_40px_rgba(0,61,121,0.08)]">
        <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-[#1c2b3a]">
          {title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#7a8a99]">
          Masukkan username dan password untuk mengakses tool internal.
        </p>
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <label className="block text-sm">
            <span className="font-semibold text-[#1c2b3a]">Username</span>
            <input
              type="text"
              value={usernameInput}
              onChange={(event) => setUsernameInput(event.target.value)}
              className="mt-1.5 w-full rounded-2xl bg-[#e8eef5] px-4 py-3 text-sm text-[#1c2b3a] outline-none ring-[#007dff] focus:ring-2"
              autoComplete="username"
            />
          </label>
          <label className="block text-sm">
            <span className="font-semibold text-[#1c2b3a]">Password</span>
            <input
              type="password"
              value={passwordInput}
              onChange={(event) => setPasswordInput(event.target.value)}
              className="mt-1.5 w-full rounded-2xl bg-[#e8eef5] px-4 py-3 text-sm text-[#1c2b3a] outline-none ring-[#007dff] focus:ring-2"
              autoComplete="current-password"
            />
          </label>
          {error && (
            <p className="rounded-2xl bg-[#fff1f1] px-4 py-3 text-sm text-[#9b1c1c]">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={checking}
            className="w-full rounded-full bg-[#007dff] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#006ae0] disabled:opacity-50"
          >
            {checking ? "Checking…" : "Sign In"}
          </button>
        </form>
      </section>
    );
  }

  return <>{children}</>;
}
