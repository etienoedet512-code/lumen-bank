"use client";

import { useState } from "react";
import { formatMoney } from "@/lib/format";
import type { Card } from "@/lib/types";
import { Icon } from "@/components/icons";

export default function CardControls({
  card,
  accountName,
  holder,
}: {
  card: Card;
  accountName: string;
  holder: string;
}) {
  const [frozen, setFrozen] = useState(card.frozen);
  const [limitCents, setLimitCents] = useState(card.monthlyLimitCents);
  const [savedLimit, setSavedLimit] = useState(card.monthlyLimitCents);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const progress = limitCents > 0 ? Math.min((card.spentCents / limitCents) * 100, 100) : 100;

  async function patch(payload: { frozen?: boolean; monthlyLimitCents?: number }) {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch(`/api/cards/${card.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "The card could not be updated.");
        return false;
      }
      return true;
    } catch {
      setError("The server did not respond. Try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function toggleFreeze() {
    const next = !frozen;
    const ok = await patch({ frozen: next });
    if (ok) {
      setFrozen(next);
      setMessage(next ? "Card frozen" : "Card unfrozen");
    }
  }

  async function saveLimit() {
    const ok = await patch({ monthlyLimitCents: limitCents });
    if (ok) {
      setSavedLimit(limitCents);
      setMessage("Limit updated");
    }
  }

  return (
    <div className="panel p-5">
      <div className="relative flex aspect-[1.586/1] w-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-[radial-gradient(500px_260px_at_85%_-10%,rgba(52,211,153,0.28),transparent_60%),linear-gradient(140deg,#121d2e,#0a111d_70%)] p-5">
        <div className="absolute right-4 top-4 flex items-center gap-2">
          {card.kind === "virtual" && (
            <span className="rounded-md border border-white/15 bg-white/10 px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wide text-white/70">
              Virtual
            </span>
          )}
          <span className="text-[15px] font-semibold italic tracking-tight text-white/90">{card.network}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-brand to-emerald-600 text-[12px] font-bold text-[#052e22]">
            L
          </span>
          <span className="text-[13px] font-semibold text-white/90">Lumen</span>
        </div>

        <div className="mt-5 h-7 w-9 rounded-md border border-amber-200/40 bg-gradient-to-br from-amber-200/80 to-amber-500/70">
          <div className="mx-auto mt-2 h-3 w-6 rounded-sm border border-amber-900/30" />
        </div>

        <p className="tnum mt-3 text-[15px] tracking-[0.16em] text-white/90">•••• •••• •••• {card.last4}</p>

        <div className="mt-auto flex items-end justify-between pt-3">
          <div>
            <p className="text-[8px] uppercase tracking-[0.16em] text-white/40">Card holder</p>
            <p className="text-[11px] font-medium text-white/85">{holder.toUpperCase()}</p>
          </div>
          <div className="text-right">
            <p className="text-[8px] uppercase tracking-[0.16em] text-white/40">Expires</p>
            <p className="tnum text-[11px] font-medium text-white/85">
              {String(card.expMonth).padStart(2, "0")}/{String(card.expYear).slice(-2)}
            </p>
          </div>
        </div>

        {frozen && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-[#081120]/75 backdrop-blur-[2px]">
            <Icon name="snow" className="h-7 w-7 text-sky-200" />
            <p className="text-[12px] font-medium text-sky-100">Card frozen</p>
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between">
        <div>
          <p className="text-[13.5px] font-medium text-slate-100">{card.label}</p>
          <p className="text-[11px] text-muted">Linked to {accountName}</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={frozen}
          onClick={toggleFreeze}
          disabled={busy}
          className={`relative h-6 w-11 rounded-full border transition disabled:opacity-60 ${
            frozen ? "border-sky-400/40 bg-sky-400/30" : "border-white/15 bg-white/10"
          }`}
          aria-label="Freeze card"
        >
          <span
            className={`absolute top-0.5 h-4.5 w-4.5 rounded-full bg-white shadow transition-all ${
              frozen ? "left-[22px]" : "left-0.5"
            }`}
            style={{ height: 18, width: 18 }}
          />
        </button>
      </div>

      <div className="mt-4 rounded-xl border border-white/[0.07] bg-white/[0.025] p-4">
        <div className="flex items-center justify-between text-[11.5px]">
          <span className="text-muted">Monthly spend</span>
          <span className="tnum text-slate-200">
            {formatMoney(card.spentCents)} / {formatMoney(limitCents)}
          </span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-brand to-emerald-300"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="mt-4 flex items-center justify-between">
          <label htmlFor={`limit-${card.id}`} className="text-[11.5px] text-muted">
            Monthly limit
          </label>
          <span className="tnum text-[12px] font-medium text-white">{formatMoney(limitCents)}</span>
        </div>
        <input
          id={`limit-${card.id}`}
          type="range"
          min={0}
          max={1000000}
          step={5000}
          value={limitCents}
          onChange={(e) => {
            setLimitCents(Number(e.target.value));
            setMessage(null);
          }}
          className="mt-2 w-full accent-emerald-400"
        />
        <div className="mt-3 flex items-center justify-between gap-2">
          <span className="text-[10.5px] text-slate-600">Changes apply at once</span>
          <button
            type="button"
            onClick={saveLimit}
            disabled={busy || limitCents === savedLimit}
            className="btn-ghost px-3 py-1.5 text-[11.5px]"
          >
            {busy ? "Saving…" : "Save limit"}
          </button>
        </div>
      </div>

      {(message || error) && (
        <p className={`mt-3 text-[11.5px] ${error ? "text-rose-300" : "text-brand"}`}>{error ?? message}</p>
      )}
    </div>
  );
}
