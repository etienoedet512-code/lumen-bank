"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AddPayeeForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [bank, setBank] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch("/api/payees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, bank, accountNumber }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "The payee could not be added.");
        return;
      }
      setName("");
      setBank("");
      setAccountNumber("");
      setMessage("Payee added.");
      router.refresh();
    } catch {
      setError("The server did not respond. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label htmlFor="payee-name" className="mb-1.5 block text-[12px] font-medium text-slate-400">
          Payee name
        </label>
        <input
          id="payee-name"
          className="field"
          placeholder="Jordan Lee"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          required
        />
      </div>
      <div>
        <label htmlFor="payee-bank" className="mb-1.5 block text-[12px] font-medium text-slate-400">
          Bank
        </label>
        <input
          id="payee-bank"
          className="field"
          placeholder="First Harbor Bank"
          value={bank}
          onChange={(e) => setBank(e.target.value)}
          maxLength={60}
          required
        />
      </div>
      <div>
        <label htmlFor="payee-account" className="mb-1.5 block text-[12px] font-medium text-slate-400">
          Account number
        </label>
        <input
          id="payee-account"
          className="field tnum"
          inputMode="numeric"
          placeholder="123456789"
          value={accountNumber}
          onChange={(e) => setAccountNumber(e.target.value.replace(/[^\d]/g, ""))}
          maxLength={17}
          required
        />
        <p className="mt-1.5 text-[10.5px] text-slate-600">6 to 17 digits. No spaces or dashes.</p>
      </div>

      {error && (
        <p className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-3.5 py-2.5 text-[12.5px] text-rose-300">
          {error}
        </p>
      )}
      {message && !error && (
        <p className="rounded-xl border border-brand/20 bg-brand/10 px-3.5 py-2.5 text-[12.5px] text-brand">
          {message}
        </p>
      )}

      <button type="submit" className="btn-primary w-full" disabled={busy}>
        {busy ? "Adding…" : "Add payee"}
      </button>
    </form>
  );
}
