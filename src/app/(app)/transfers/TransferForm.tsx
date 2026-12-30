"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { formatMoney } from "@/lib/format";
import type { Account, Payee } from "@/lib/types";
import { Icon } from "@/components/icons";

type Mode = "account" | "payee";

type Result = {
  reference: string;
  balanceCents: number;
  label: string;
  amountCents: number;
};

export default function TransferForm({
  accounts,
  payees,
}: {
  accounts: Account[];
  payees: Payee[];
}) {
  const [mode, setMode] = useState<Mode>("account");
  const [fromId, setFromId] = useState(accounts[0]?.id ?? "");
  const [destId, setDestId] = useState(accounts[1]?.id ?? "");
  const [amount, setAmount] = useState("");
  const [memo, setMemo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  const from = accounts.find((a) => a.id === fromId);
  const amountCents = useMemo(() => Math.round((Number(amount) || 0) * 100), [amount]);
  const destinations = mode === "account" ? accounts.filter((a) => a.id !== fromId) : payees;

  function changeMode(next: Mode) {
    setMode(next);
    setError(null);
    setDestId(next === "account" ? accounts.find((a) => a.id !== fromId)?.id ?? "" : payees[0]?.id ?? "");
  }

  function changeFrom(next: string) {
    setFromId(next);
    if (mode === "account" && (destId === next || !destId)) {
      setDestId(accounts.find((a) => a.id !== next)?.id ?? "");
    }
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (!from) return setError("Choose the account to send from.");
    if (!destId) return setError(mode === "account" ? "Choose the account to receive." : "Choose a payee.");
    if (amountCents <= 0) return setError("Enter an amount greater than $0.");
    if (amountCents > 5_000_000) return setError("The limit for one transfer is $50,000.");
    if (amountCents > from.balanceCents) return setError(`${from.name} has only ${formatMoney(from.balanceCents)} available.`);

    setSubmitting(true);
    try {
      const response = await fetch("/api/transfer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fromAccountId: fromId,
          destinationType: mode,
          destinationId: destId,
          amount: amount,
          memo,
        }),
      });
      const data = (await response.json()) as Result & { error?: string };
      if (!response.ok) {
        setError(data.error ?? "The transfer did not go through.");
        return;
      }
      setResult({ ...data, amountCents });
      setAmount("");
      setMemo("");
    } catch {
      setError("The server did not respond. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    return (
      <div className="flex flex-col items-center py-8 text-center fade-in">
        <span className="flex h-16 w-16 items-center justify-center rounded-full border border-brand/30 bg-brand/10 text-brand">
          <Icon name="check" className="h-7 w-7" />
        </span>
        <h2 className="mt-5 text-xl font-semibold text-white">Money sent</h2>
        <p className="tnum mt-1 text-[28px] font-semibold text-white">{formatMoney(result.amountCents)}</p>
        <p className="mt-1 text-sm text-muted">{result.label}</p>

        <div className="mt-6 w-full max-w-sm rounded-xl border border-white/[0.07] bg-white/[0.025] p-4 text-left">
          <div className="flex items-center justify-between text-[12.5px]">
            <span className="text-muted">Reference</span>
            <span className="font-mono text-[11.5px] text-slate-200">{result.reference}</span>
          </div>
          <div className="mt-2.5 flex items-center justify-between text-[12.5px]">
            <span className="text-muted">New balance</span>
            <span className="tnum text-slate-200">{formatMoney(result.balanceCents)}</span>
          </div>
          <div className="mt-2.5 flex items-center justify-between text-[12.5px]">
            <span className="text-muted">Status</span>
            <span className="text-brand">Completed</span>
          </div>
        </div>

        <div className="mt-6 flex gap-3">
          <button onClick={() => setResult(null)} className="btn-ghost">
            Make another transfer
          </button>
          <Link href="/transactions" className="btn-primary">
            View activity
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit}>
      <div className="mb-5 flex rounded-xl border border-white/[0.08] bg-white/[0.03] p-1">
        {(
          [
            { key: "account" as Mode, label: "To my accounts" },
            { key: "payee" as Mode, label: "To a payee" },
          ]
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => changeMode(tab.key)}
            className={`flex-1 rounded-lg px-3 py-2 text-[12.5px] font-medium transition ${
              mode === tab.key ? "bg-white/[0.09] text-white" : "text-muted hover:text-slate-200"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        <div>
          <label htmlFor="from" className="mb-1.5 block text-[12px] font-medium text-slate-400">
            From
          </label>
          <select id="from" className="field" value={fromId} onChange={(e) => changeFrom(e.target.value)}>
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name} · {formatMoney(account.balanceCents)}
              </option>
            ))}
          </select>
          {from && (
            <p className="mt-1.5 text-[11px] text-muted">
              Available: <span className="tnum text-slate-300">{formatMoney(from.balanceCents)}</span> · •••• {from.number}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="dest" className="mb-1.5 block text-[12px] font-medium text-slate-400">
            To
          </label>
          <select id="dest" className="field" value={destId} onChange={(e) => setDestId(e.target.value)}>
            {destinations.length === 0 && (
              <option value="">
                {mode === "account" ? "Add a second account first" : "Add a payee first"}
              </option>
            )}
            {mode === "account"
              ? accounts
                  .filter((a) => a.id !== fromId)
                  .map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.name} · •••• {account.number}
                    </option>
                  ))
              : payees.map((payee) => (
                  <option key={payee.id} value={payee.id}>
                    {payee.name} · {payee.bank}
                  </option>
                ))}
          </select>
          {mode === "payee" && payees.length === 0 && (
            <p className="mt-1.5 text-[11px] text-amber-300">
              No payees yet.{" "}
              <Link href="/payees" className="underline underline-offset-2">
                Add a payee
              </Link>
            </p>
          )}
        </div>

        <div>
          <label htmlFor="amount" className="mb-1.5 block text-[12px] font-medium text-slate-400">
            Amount
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[18px] text-slate-500">
              $
            </span>
            <input
              id="amount"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0.01"
              max="50000"
              placeholder="0.00"
              className="field tnum py-3 pl-9 text-[20px] font-semibold"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>
          <div className="mt-2 flex gap-2">
            {[25, 100, 500].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setAmount(String(value))}
                className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1 text-[11.5px] text-slate-300 transition hover:border-white/20 hover:text-white"
              >
                ${value}
              </button>
            ))}
            {from && (
              <button
                type="button"
                onClick={() => setAmount((from.balanceCents / 100).toFixed(2))}
                className="ml-auto rounded-lg px-2 py-1 text-[11.5px] text-muted hover:text-white"
              >
                Max
              </button>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="memo" className="mb-1.5 block text-[12px] font-medium text-slate-400">
            Note <span className="text-slate-600">(optional)</span>
          </label>
          <input
            id="memo"
            className="field"
            placeholder="What is this for?"
            maxLength={80}
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
          />
        </div>

        <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] px-4 py-3">
          <div className="flex items-center justify-between text-[12px]">
            <span className="text-muted">Transfer fee</span>
            <span className="text-brand">$0.00</span>
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[12px]">
            <span className="text-muted">Total to send</span>
            <span className="tnum font-medium text-white">{formatMoney(amountCents)}</span>
          </div>
        </div>

        {error && (
          <p className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-3.5 py-2.5 text-[12.5px] text-rose-300">
            {error}
          </p>
        )}

        <button type="submit" className="btn-primary w-full py-3" disabled={submitting}>
          {submitting ? "Sending…" : `Send ${amountCents > 0 ? formatMoney(amountCents) : "money"}`}
        </button>
        <p className="flex items-center justify-center gap-1.5 text-[10.5px] text-slate-600">
          <Icon name="lock" className="h-3 w-3" />
          Protected transfer · 256-bit encryption
        </p>
      </div>
    </form>
  );
}
