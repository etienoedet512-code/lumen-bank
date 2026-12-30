import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { readUserDb } from "@/lib/store";
import { searchTransactions } from "@/lib/analytics";
import { formatMoney, formatDate } from "@/lib/format";
import { PageHeader } from "@/components/PageHeader";
import { TransactionList } from "@/components/TransactionList";
import { Icon } from "@/components/icons";

const categories = [
  "Groceries",
  "Dining",
  "Shopping",
  "Transport",
  "Utilities",
  "Subscriptions",
  "Health",
  "Travel",
  "Housing",
  "Income",
  "Deposit",
  "Transfer",
];

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const q = one(sp.q);
  const accountId = one(sp.account) || "all";
  const kind = one(sp.kind) || "all";
  const category = one(sp.category) || "all";

  const user = await getSessionUser();
  if (!user) redirect("/login");
  const db = await readUserDb(user.id);
  const list = searchTransactions(db, { q, accountId, kind, category });
  const net = list.reduce((s, t) => s + t.amountCents, 0);

  const groups: { label: string; items: typeof list }[] = [];
  for (const t of list) {
    const label = formatDate(t.date);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(t);
    else groups.push({ label, items: [t] });
  }

  const hasFilters = Boolean(q) || accountId !== "all" || kind !== "all" || category !== "all";

  return (
    <div className="fade-in">
      <PageHeader
        title="Activity"
        subtitle={`${list.length} transactions · Net ${formatMoney(net, { signed: true })}`}
        action={{ href: "/transfers", label: "Transfer" }}
      />

      <form method="get" className="panel grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-4">
          <label htmlFor="q" className="mb-1.5 block text-[11px] font-medium text-slate-400">
            Search
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
              <Icon name="search" className="h-4 w-4" />
            </span>
            <input
              id="q"
              name="q"
              defaultValue={q}
              placeholder="Merchant or reference"
              className="field pl-9"
            />
          </div>
        </div>
        <div className="lg:col-span-3">
          <label htmlFor="account" className="mb-1.5 block text-[11px] font-medium text-slate-400">
            Account
          </label>
          <select id="account" name="account" defaultValue={accountId} className="field">
            <option value="all">All accounts</option>
            {db.accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
        <div className="lg:col-span-2">
          <label htmlFor="kind" className="mb-1.5 block text-[11px] font-medium text-slate-400">
            Type
          </label>
          <select id="kind" name="kind" defaultValue={kind} className="field">
            <option value="all">All</option>
            <option value="in">Money in</option>
            <option value="out">Money out</option>
          </select>
        </div>
        <div className="lg:col-span-2">
          <label htmlFor="category" className="mb-1.5 block text-[11px] font-medium text-slate-400">
            Category
          </label>
          <select id="category" name="category" defaultValue={category} className="field">
            <option value="all">All</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="flex gap-2 lg:col-span-1">
          <button type="submit" className="btn-primary flex-1 px-3">
            Filter
          </button>
        </div>
        {hasFilters && (
          <div className="lg:col-span-12">
            <Link href="/transactions" className="text-[11.5px] text-muted underline-offset-4 hover:text-white hover:underline">
              Clear filters
            </Link>
          </div>
        )}
      </form>

      <div className="panel mt-4 p-4 sm:p-6">
        {groups.length === 0 ? (
          <div className="py-14 text-center">
            <p className="text-sm text-muted">No transactions match these filters.</p>
            <Link href="/transactions" className="btn-ghost mt-4">
              Clear filters
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {groups.map((group) => (
              <section key={group.label}>
                <div className="mb-1 flex items-center justify-between border-b border-white/[0.06] pb-2">
                  <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                    {group.label}
                  </h2>
                  <span className="tnum text-[11px] text-slate-600">
                    {formatMoney(group.items.reduce((s, t) => s + t.amountCents, 0), { signed: true })}
                  </span>
                </div>
                <TransactionList transactions={group.items} accounts={db.accounts} showAccount />
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
