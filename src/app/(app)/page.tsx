import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import {
  cashflow,
  spendingByCategory,
  spendingChange,
  totalBalance,
} from "@/lib/analytics";
import { readUserDb, sortTransactions } from "@/lib/store";
import { formatMoney, categoryMeta } from "@/lib/format";
import { AccountCard } from "@/components/AccountCard";
import { TransactionList } from "@/components/TransactionList";
import { PageHeader } from "@/components/PageHeader";
import { Icon } from "@/components/icons";

export default async function OverviewPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const db = await readUserDb(user.id);

  const total = totalBalance(db);
  const flows = cashflow(db);
  const thisMonth = flows[flows.length - 1] ?? { label: "", incomeCents: 0, spendCents: 0 };
  const spend = spendingByCategory(db);
  const spendTotal = spend.reduce((sum, s) => sum + s.amountCents, 0);
  const change = spendingChange(db);
  const recent = sortTransactions(db.transactions).slice(0, 6);
  const maxFlow = Math.max(...flows.flatMap((f) => [f.incomeCents, f.spendCents]), 1);

  const segmentTotal = spendTotal || 1;
  let running = 0;
  const segments = (spend.length ? spend : [{ category: "None", amountCents: 1 }]).map((slice) => {
    const color = slice.category === "None" ? "#243049" : categoryMeta(slice.category).color;
    const start = (running / segmentTotal) * 360;
    running += slice.amountCents;
    const end = (running / segmentTotal) * 360;
    return `${color} ${start}deg ${end}deg`;
  });

  const net = flows.reduce((sum, f) => sum + f.incomeCents - f.spendCents, 0);
  const sparkValues = flows.reduce<number[]>((acc, f) => {
    const prev = acc.length ? acc[acc.length - 1] : 0;
    acc.push(prev + (f.incomeCents - f.spendCents) / 100);
    return acc;
  }, []);
  const minSpark = Math.min(...sparkValues);
  const maxSpark = Math.max(...sparkValues);
  const spread = maxSpark - minSpark || 1;
  const points = sparkValues
    .map((v, i) => {
      const x = (i / Math.max(sparkValues.length - 1, 1)) * 300;
      const y = 74 - ((v - minSpark) / spread) * 56;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const firstName = user.name.split(" ")[0];

  return (
    <div className="fade-in">
      <PageHeader
        title={`${greeting}, ${firstName}`}
        subtitle={new Date().toLocaleDateString("en-US", {
          weekday: "long",
          month: "long",
          day: "numeric",
        })}
        action={{ href: "/transfers", label: "Move money" }}
      />

      <section className="grid gap-4 lg:grid-cols-3">
        <div className="panel relative flex flex-col overflow-hidden p-6 sm:p-7 lg:col-span-2">
          <div className="absolute inset-0 bg-[radial-gradient(520px_260px_at_95%_0%,rgba(52,211,153,0.14),transparent_65%)]" />
          <div className="relative flex flex-wrap items-start justify-between gap-6">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-slate-500">
                Total balance
              </p>
              <p className="tnum mt-2 text-[38px] font-semibold leading-none text-white sm:text-[44px]">
                {formatMoney(total)}
              </p>
              <p className="mt-2.5 text-[12.5px] text-muted">
                Across {db.accounts.length} accounts · {db.accounts[0]?.currency ?? "USD"}
              </p>
            </div>
            <div className="flex gap-2">
              <span className="flex items-center gap-1.5 rounded-full border border-brand/20 bg-brand/10 px-3 py-1.5 text-[11.5px] font-medium text-brand">
                <Icon name="arrow-down" className="h-3.5 w-3.5" />
                {formatMoney(thisMonth.incomeCents)} in
              </span>
              <span className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11.5px] font-medium text-slate-300">
                <Icon name="arrow-up" className="h-3.5 w-3.5" />
                {formatMoney(thisMonth.spendCents)} out
              </span>
            </div>
          </div>

          <div className="relative mt-auto flex items-center justify-between gap-6 pt-8">
            <div className="flex-1">
              <div className="flex items-end justify-between">
                <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-slate-500">
                  Net cash flow · 6 months
                </p>
                <p className="text-[11px] text-muted">
                  <span className={net >= 0 ? "text-brand" : "text-rose-300"}>
                    {net >= 0 ? "+" : ""}
                    {formatMoney(net)}
                  </span>{" "}
                  saved
                </p>
              </div>
              <svg viewBox="0 0 300 80" className="mt-3 h-[110px] w-full" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="spark" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#34d399" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#34d399" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <polygon points={`0,80 ${points} 300,80`} fill="url(#spark)" />
                <polyline
                  points={points}
                  fill="none"
                  stroke="#34d399"
                  strokeWidth="2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              </svg>
              <div className="mt-1 flex justify-between text-[10px] text-slate-600">
                {flows.map((f) => (
                  <span key={f.label}>{f.label}</span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="panel p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-white">Spending this month</h2>
            <Link href="/transactions" className="shrink-0 text-[11.5px] text-muted transition hover:text-brand">
              Details
            </Link>
          </div>
          <div className="mt-5 flex items-center justify-center">
            <div className="relative flex h-[168px] w-[168px] items-center justify-center rounded-full">
              <div
                className="absolute inset-0 rounded-full"
                style={{ background: `conic-gradient(${segments.join(", ")})` }}
              />
              <div className="absolute inset-[18px] rounded-full border border-white/[0.06] bg-[#0b1220]" />
              <div className="relative text-center">
                <p className="tnum text-[22px] font-semibold text-white">{formatMoney(spendTotal)}</p>
                <p className="mt-0.5 text-[10.5px] text-muted">
                  {change.pct >= 0 ? "+" : ""}
                  {change.pct.toFixed(1)}% vs last month
                </p>
              </div>
            </div>
          </div>
          <ul className="mt-5 space-y-2.5">
            {spend.slice(0, 4).map((slice) => {
              const pct = spendTotal ? Math.round((slice.amountCents / spendTotal) * 100) : 0;
              const meta = categoryMeta(slice.category);
              return (
                <li key={slice.category} className="flex items-center gap-2.5 text-[12px]">
                  <span className="h-2 w-2 rounded-full" style={{ background: meta.color }} />
                  <span className="text-slate-300">{slice.category}</span>
                  <span className="ml-auto text-muted">{pct}%</span>
                  <span className="tnum w-[72px] text-right text-slate-200">
                    {formatMoney(slice.amountCents)}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="mt-8">
        <div className="mb-3.5 flex items-center justify-between">
          <h2 className="text-[15px] font-semibold text-white">Your accounts</h2>
          <Link href="/accounts" className="flex items-center gap-1 text-[12px] text-muted hover:text-brand">
            View all <Icon name="chevron-right" className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {db.accounts.map((account) => (
            <AccountCard key={account.id} account={account} />
          ))}
        </div>
      </section>

      <section className="mt-8 grid gap-4 lg:grid-cols-3">
        <div className="panel p-5 sm:p-6 lg:col-span-2">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-white">Recent activity</h2>
            <Link href="/transactions" className="flex items-center gap-1 text-[12px] text-muted hover:text-brand">
              See all <Icon name="chevron-right" className="h-3.5 w-3.5" />
            </Link>
          </div>
          <TransactionList transactions={recent} accounts={db.accounts} showAccount />
        </div>

        <div className="panel flex flex-col p-5 sm:p-6">
          <h2 className="text-[15px] font-semibold text-white">Quick actions</h2>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            {[
              { href: "/transfers", icon: "transfer" as const, label: "Send money" },
              { href: "/payees", icon: "users" as const, label: "Add payee" },
              { href: "/cards", icon: "snow" as const, label: "Freeze card" },
              { href: "/accounts", icon: "wallet" as const, label: "Accounts" },
            ].map((action) => (
              <Link
                key={action.label}
                href={action.href}
                className="flex flex-col gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3.5 text-[12px] text-slate-300 transition hover:border-white/15 hover:bg-white/[0.05]"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand/10 text-brand">
                  <Icon name={action.icon} className="h-4 w-4" />
                </span>
                {action.label}
              </Link>
            ))}
          </div>

          <div className="mt-4 rounded-xl border border-white/[0.07] bg-white/[0.025] p-4">
            <p className="text-[11px] uppercase tracking-[0.14em] text-slate-500">Cash flow</p>
            <div className="mt-3 flex h-16 items-end gap-2">
              {flows.map((flow) => (
                <div key={flow.label} className="flex flex-1 flex-col items-center gap-1">
                  <div className="flex h-12 w-full items-end justify-center gap-[3px]">
                    <div
                      className="w-1/3 rounded-sm bg-brand/80"
                      style={{ height: `${Math.max((flow.incomeCents / maxFlow) * 48, 3)}px` }}
                    />
                    <div
                      className="w-1/3 rounded-sm bg-white/20"
                      style={{ height: `${Math.max((flow.spendCents / maxFlow) * 48, 3)}px` }}
                    />
                  </div>
                  <span className="text-[9px] text-slate-600">{flow.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
