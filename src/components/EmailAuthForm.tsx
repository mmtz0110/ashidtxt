"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type AuthMode = "login" | "signup";

export function EmailAuthForm({
  nextPath,
}: {
  nextPath: string;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setMessage(null);
    setError(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setError(null);

    const normalizedEmail = email.trim().toLowerCase();
    if (mode === "signup" && password.length < 8) {
      setError("Kata sandi harus terdiri dari minimal 8 karakter.");
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setError("Supabase belum terhubung. Isi konfigurasi di file .env.local.");
      return;
    }

    setPending(true);
    if (mode === "login") {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });
      setPending(false);

      if (signInError) {
        setError("Email atau kata sandi salah. Jika baru mendaftar, cek email konfirmasi.");
        return;
      }

      router.replace(nextPath);
      router.refresh();
      return;
    }

    const callbackUrl = new URL("/auth/callback", window.location.origin);
    callbackUrl.searchParams.set("next", nextPath);
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: normalizedEmail,
      password,
      options: {
        data: fullName.trim() ? { full_name: fullName.trim() } : {},
        emailRedirectTo: callbackUrl.toString(),
      },
    });
    setPending(false);

    if (signUpError) {
      setError(signUpError.message);
      return;
    }

    if (data.session) {
      router.replace(nextPath);
      router.refresh();
      return;
    }

    setMessage("Akun dibuat. Buka tautan konfirmasi yang dikirim ke emailmu, lalu masuk.");
    setMode("login");
    setPassword("");
  }

  return (
    <div className="mt-7">
      <div
        aria-label="Pilih masuk atau daftar akun"
        className="grid grid-cols-2 rounded-full bg-black/[0.05] p-1 dark:bg-white/[0.07]"
        role="tablist"
      >
        <button
          aria-selected={mode === "login"}
          className={`min-h-10 rounded-full px-4 text-sm font-semibold transition-colors ${mode === "login" ? "bg-[var(--surface)] text-[var(--ink)] shadow-sm" : "text-[var(--muted)]"}`}
          onClick={() => switchMode("login")}
          role="tab"
          type="button"
        >
          Masuk
        </button>
        <button
          aria-selected={mode === "signup"}
          className={`min-h-10 rounded-full px-4 text-sm font-semibold transition-colors ${mode === "signup" ? "bg-[var(--surface)] text-[var(--ink)] shadow-sm" : "text-[var(--muted)]"}`}
          onClick={() => switchMode("signup")}
          role="tab"
          type="button"
        >
          Daftar akun
        </button>
      </div>

      <form className="mt-5 space-y-4" onSubmit={submit}>
        {mode === "signup" ? (
          <div>
            <label className="mb-1.5 block text-sm font-medium" htmlFor="auth-full-name">
              Nama <span className="text-[var(--muted)]">(opsional)</span>
            </label>
            <input
              autoComplete="name"
              className="min-h-12 w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 text-sm"
              id="auth-full-name"
              maxLength={80}
              onChange={(event) => setFullName(event.target.value)}
              value={fullName}
            />
          </div>
        ) : null}
        <div>
          <label className="mb-1.5 block text-sm font-medium" htmlFor="auth-email">
            Email
          </label>
          <input
            autoComplete="email"
            className="min-h-12 w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 text-sm"
            id="auth-email"
            onChange={(event) => setEmail(event.target.value)}
            required
            type="email"
            value={email}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium" htmlFor="auth-password">
            Kata sandi
          </label>
          <input
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            className="min-h-12 w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 text-sm"
            id="auth-password"
            minLength={mode === "signup" ? 8 : undefined}
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
          {mode === "signup" ? (
            <p className="mt-1.5 text-xs text-[var(--muted)]">Minimal 8 karakter.</p>
          ) : null}
        </div>
        {error ? (
          <p className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-sm text-rose-900 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200" role="alert">
            {error}
          </p>
        ) : null}
        {message ? (
          <p className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200" role="status">
            {message}
          </p>
        ) : null}
        <button
          className="flex min-h-12 w-full items-center justify-center rounded-full bg-[var(--ink)] px-5 text-sm font-semibold text-[var(--page)] transition-transform hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={pending}
          type="submit"
        >
          {pending
            ? mode === "login" ? "Memeriksa..." : "Membuat akun..."
            : mode === "login" ? "Masuk" : "Buat akun"}
        </button>
      </form>
    </div>
  );
}
