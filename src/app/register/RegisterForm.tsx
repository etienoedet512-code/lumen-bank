"use client";

import { useState } from "react";
import Link from "next/link";

export default function RegisterForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (name.trim().length < 2) return setError("Enter your full name.");
    if (password.length < 8) return setError("Use at least 8 characters for your password.");
    if (password !== confirm) return setError("The two passwords do not match.");

    setLoading(true);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "The account could not be created.");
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

      <h1 className="text-[26px] font-semibold tracking-tight text-white">Open your account</h1>
      <p className="mt-1.5 text-sm text-muted">It takes about a minute. No fees, no minimums.</p>

      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <div>
          <label htmlFor="name" className="mb-1.5 block text-[12px] font-medium text-slate-400">
            Full name
          </label>
          <input
            id="name"
            type="text"
            autoComplete="name"
            className="field"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            required
          />
        </div>
        <div>
          <label htmlFor="email" className="mb-1.5 block text-[12px] font-medium text-slate-400">
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            className="field"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxLength={120}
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
            autoComplete="new-password"
            className="field"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            maxLength={200}
            required
          />
          <p className="mt-1.5 text-[10.5px] text-slate-600">At least 8 characters.</p>
        </div>
        <div>
          <label htmlFor="confirm" className="mb-1.5 block text-[12px] font-medium text-slate-400">
            Confirm password
          </label>
          <input
            id="confirm"
            type="password"
            autoComplete="new-password"
            className="field"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            minLength={8}
            maxLength={200}
            required
          />
        </div>

        {error && (
          <p className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-3.5 py-2.5 text-[12.5px] text-rose-300">
            {error}
          </p>
        )}

        <button type="submit" className="btn-primary w-full" disabled={loading}>
          {loading ? "Creating account…" : "Create account"}
        </button>
      </form>

      <p className="mt-6 text-center text-[12.5px] text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-brand underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>

      <p className="mt-6 flex items-center justify-center gap-1.5 text-[11px] text-slate-600">
        <span className="h-1.5 w-1.5 rounded-full bg-brand" />
        Your password is stored only as a secure hash.
      </p>
    </div>
  );
}
