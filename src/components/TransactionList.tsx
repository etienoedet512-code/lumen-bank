import type { Account, Transaction } from "@/lib/types";
import { categoryMeta, formatMoney, formatShortDate } from "@/lib/format";

export function TransactionList({
  transactions,
  accounts,
  showAccount = false,
  emptyLabel = "No transactions yet.",
}: {
  transactions: Transaction[];
  accounts: Account[];
  showAccount?: boolean;
  emptyLabel?: string;
}) {
  const names = new Map(accounts.map((a) => [a.id, a.name]));

  if (transactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-14 text-center">
        <span className="text-2xl">🗂️</span>
        <p className="text-sm text-muted">{emptyLabel}</p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-white/[0.05]">
      {transactions.map((t) => {
        const meta = categoryMeta(t.category);
        const positive = t.amountCents > 0;
        return (
          <li key={t.id} className="flex items-center gap-3.5 px-1 py-3.5 sm:px-2">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[15px]"
              style={{ backgroundColor: `${meta.color}18`, border: `1px solid ${meta.color}28` }}
            >
              {meta.icon}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-[13.5px] font-medium text-slate-100">{t.merchant}</p>
                {t.status === "pending" && (
                  <span className="rounded-md bg-amber-400/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-amber-300">
                    Pending
                  </span>
                )}
              </div>
              <p className="truncate text-[11.5px] text-muted">
                {t.category}
                {showAccount ? ` · ${names.get(t.accountId) ?? "Account"}` : ` · ${formatShortDate(t.date)}`}
                <span className="hidden sm:inline"> · {t.reference}</span>
              </p>
            </div>
            <div className="text-right">
              <p className={`tnum text-[13.5px] font-semibold ${positive ? "text-brand" : "text-slate-100"}`}>
                {formatMoney(t.amountCents, { signed: true })}
              </p>
              {showAccount && <p className="text-[10.5px] text-muted">{formatShortDate(t.date)}</p>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
