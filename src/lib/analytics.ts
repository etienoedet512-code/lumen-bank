import type { DB, MonthFlow, SpendingSlice, Transaction } from "./types";
import { currentMonthKey, monthKey, sortTransactions } from "./store";

export function totalBalance(db: DB) {
  return db.accounts.reduce((sum, a) => sum + a.balanceCents, 0);
}

export function monthTransactions(db: DB, key = currentMonthKey()) {
  return db.transactions.filter((t) => monthKey(t.date) === key);
}

export function spendingByCategory(db: DB): SpendingSlice[] {
  const map = new Map<string, number>();
  for (const t of monthTransactions(db)) {
    if (t.amountCents >= 0 || t.category === "Transfer") continue;
    map.set(t.category, (map.get(t.category) ?? 0) + Math.abs(t.amountCents));
  }
  return [...map.entries()]
    .map(([category, amountCents]) => ({ category, amountCents }))
    .sort((a, b) => b.amountCents - a.amountCents);
}

export function cashflow(db: DB, months = 6): MonthFlow[] {
  const out: MonthFlow[] = [];
  const now = new Date();
  for (let i = months - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const list = db.transactions.filter((t) => monthKey(t.date) === `${d.getFullYear()}-${d.getMonth()}`);
    const incomeCents = list.filter((t) => t.amountCents > 0).reduce((s, t) => s + t.amountCents, 0);
    const spendCents = list
      .filter((t) => t.amountCents < 0 && t.category !== "Transfer")
      .reduce((s, t) => s + Math.abs(t.amountCents), 0);
    out.push({
      label: d.toLocaleDateString("en-US", { month: "short" }),
      incomeCents,
      spendCents,
    });
  }
  return out;
}

export function searchTransactions(
  db: DB,
  opts: { accountId?: string; q?: string; kind?: string; category?: string } = {},
): Transaction[] {
  let list = db.transactions;
  if (opts.accountId && opts.accountId !== "all") {
    list = list.filter((t) => t.accountId === opts.accountId);
  }
  if (opts.kind === "in") list = list.filter((t) => t.amountCents > 0);
  if (opts.kind === "out") list = list.filter((t) => t.amountCents < 0);
  if (opts.category && opts.category !== "all") {
    list = list.filter((t) => t.category === opts.category);
  }
  if (opts.q) {
    const q = opts.q.toLowerCase();
    list = list.filter(
      (t) =>
        t.merchant.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.reference.toLowerCase().includes(q),
    );
  }
  return sortTransactions(list);
}

export function spendingChange(db: DB) {
  const now = new Date();
  const thisKey = currentMonthKey();
  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevKey = `${prev.getFullYear()}-${prev.getMonth()}`;
  const sum = (key: string) =>
    db.transactions
      .filter((t) => monthKey(t.date) === key && t.amountCents < 0 && t.category !== "Transfer")
      .reduce((s, t) => s + Math.abs(t.amountCents), 0);
  const current = sum(thisKey);
  const before = sum(prevKey);
  return { current, before, pct: before ? ((current - before) / before) * 100 : 0 };
}
