"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, Sparkles } from "lucide-react";
import { CONCERT_PRESENTER, CONCERT_TITLE, CONCERT_VENUE } from "@/lib/concerts";

export default function PasswordGate() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!password.trim() || submitting) return;

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Incorrect password");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-12">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(34,211,238,0.16),_transparent_50%),radial-gradient(circle_at_bottom_right,_rgba(59,130,246,0.14),_transparent_45%)]" />

      <div className="relative w-full max-w-md rounded-2xl border border-slate-800/80 bg-slate-950/85 p-7 shadow-2xl shadow-cyan-950/30 backdrop-blur-xl sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-cyan-400/30 bg-cyan-500/10 text-cyan-300">
            <Lock className="h-5 w-5" />
          </div>
          <p className="mb-1 inline-flex items-center gap-1.5 text-[11px] font-medium tracking-widest text-cyan-300/90 uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            {CONCERT_PRESENTER}
          </p>
          <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
            {CONCERT_TITLE}
          </h1>
          <p className="mt-1.5 text-xs text-slate-400">{CONCERT_VENUE}</p>
          <p className="mt-3 text-sm text-slate-300">
            Fan Ticket Calendar &amp; Exchange Board
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="gate-password"
              className="mb-1.5 block text-xs font-medium tracking-wide text-slate-300 uppercase"
            >
              Access Password
            </label>
            <div className="relative">
              <input
                id="gate-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter fan board password"
                autoFocus
                autoComplete="current-password"
                className="w-full rounded-xl border border-slate-700/80 bg-slate-900/90 px-4 py-3 pr-11 text-sm text-white placeholder-slate-500 transition outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-400 hover:text-slate-200"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-200"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !password.trim()}
            className="w-full rounded-xl bg-gradient-to-r from-cyan-400 to-sky-500 px-4 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:from-cyan-300 hover:to-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? "Unlocking..." : "Enter Ticket Board"}
          </button>
        </form>
      </div>
    </main>
  );
}
