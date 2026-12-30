"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatMoney } from "@/lib/format";

export default function AddMoneyForm({ accountId }: { accountId: string }) {
  const router = useRouter();
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);

    const cents = Math.round((Number(amount) || 0) * 100);
    if (cents <= 0) return setError("Enter an amount greater than $0.");
    if (cents > 2_500_000) return setError("The limit for one deposit is $25,000.");

    setBusy(true);
    try {
      const response = await fetch(`/api/accounts/${accountId}/deposit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "The deposit failed.");
        return;
      }
      setAmount("");
      setMessage(`Deposited ${formatMoney(cents)}.`);
      router.refresh();
    } catch {
      setError("The server did not respond. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel p-5">
      <h2 className="text-[13px] font-semibold text-white">Add money</h2>
      <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
        Move money from your external bank into this account. It arrives at once.
      </p>
      <form onSubmit={onSubmit} className="mt-4 space-y-3">
        <div className="relative">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[14px] text-slate-500">
            $
          </span>
          <input
            id="deposit-amount"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0.01"
            max="25000"
            placeholder="0.00"
            aria-label="Deposit amount"
            className="field tnum pl-8"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </div>
        {error && (
          <p className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-3.5 py-2 text-[12px] text-rose-300">
            {error}
          </p>
        )}
        {message && !error && (
          <p className="rounded-xl border border-brand/20 bg-brand/10 px-3.5 py-2 text-[12px] text-brand">
            {message}
          </p>
        )}
        <button type="submit" className="btn-primary w-full" disabled={busy}>
          {busy ? "Adding…" : "Add money"}
        </button>
      </form>
    </div>
  );
}
