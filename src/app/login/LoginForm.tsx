"use client";

import { useState } from "react";
import Link from "next/link";

export default function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Sign in failed.");
        setLoading(false);
        return;
      }
      window.location.href = "/";
    } catch {
      setError("The server did not respond. Try again.");
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-[400px] fade-in">
      <div className="mb-8 flex items-center gap-3 lg:hidden">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-emerald-600 text-base font-bold text-[#052e22]">
          L
        </span>
        <span className="text-lg font-semibold tracking-tight">Lumen</span>
      </div>

      <h1 className="text-[26px] font-semibold tracking-tight text-white">Welcome back</h1>
      <p className="mt-1.5 text-sm text-muted">Sign in to see your accounts.</p>

      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <div>
          <label htmlFor="email" className="mb-1.5 block text-[12px] font-medium text-slate-400">
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="username"
            className="field"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div>
          <label htmlFor="password" className="mb-1.5 block text-[12px] font-medium text-slate-400">
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            className="field"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        {error && (
          <p className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-3.5 py-2.5 text-[12.5px] text-rose-300">
            {error}
          </p>
        )}

        <button type="submit" className="btn-primary w-full" disabled={loading}>
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <p className="mt-6 text-center text-[12.5px] text-muted">
        New to Lumen?{" "}
        <Link href="/register" className="font-medium text-brand underline-offset-4 hover:underline">
          Open an account
        </Link>
      </p>

      <p className="mt-6 flex items-center justify-center gap-1.5 text-[11px] text-slate-600">
        <span className="h-1.5 w-1.5 rounded-full bg-brand" />
        Your session is protected with bank-grade security.
      </p>
    </div>
  );
}
