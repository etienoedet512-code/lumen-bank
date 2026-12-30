import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { readUserDb, monthKey, currentMonthKey } from "@/lib/store";
import { totalBalance } from "@/lib/analytics";
import { formatMoney } from "@/lib/format";
import { PageHeader } from "@/components/PageHeader";
import { AccountCard } from "@/components/AccountCard";
import { Icon } from "@/components/icons";

export default async function AccountsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const db = await readUserDb(user.id);
  const total = totalBalance(db);
  const key = currentMonthKey();

  return (
    <div className="fade-in">
      <PageHeader
        title="Accounts"
        subtitle={`${db.accounts.length} accounts · ${formatMoney(total)} total`}
        action={{ href: "/transfers", label: "Transfer" }}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {db.accounts.map((account) => (
          <AccountCard key={account.id} account={account} />
        ))}
      </div>

      <div className="panel mt-6 overflow-hidden">
        <div className="border-b border-white/[0.06] px-5 py-4 sm:px-6">
          <h2 className="text-[15px] font-semibold text-white">Account details</h2>
          <p className="mt-0.5 text-[12px] text-muted">Monthly activity for {new Date().toLocaleDateString("en-US", { month: "long" })}</p>
        </div>
        <div className="divide-y divide-white/[0.05]">
          {db.accounts.map((account) => {
            const tx = db.transactions.filter((t) => t.accountId === account.id && monthKey(t.date) === key);
            const inflow = tx.filter((t) => t.amountCents > 0).reduce((s, t) => s + t.amountCents, 0);
            const outflow = tx
              .filter((t) => t.amountCents < 0)
              .reduce((s, t) => s + Math.abs(t.amountCents), 0);
            return (
              <div key={account.id} className="flex flex-wrap items-center gap-4 px-5 py-4 sm:px-6">
                <div className="min-w-[160px] flex-1">
                  <p className="text-[13.5px] font-medium text-slate-100">{account.name}</p>
                  <p className="mt-0.5 text-[11.5px] text-muted">
                    Account •••• {account.number} · Routing 021000021
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] uppercase tracking-wide text-slate-500">In</p>
                  <p className="tnum text-[12.5px] text-brand">{formatMoney(inflow)}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] uppercase tracking-wide text-slate-500">Out</p>
                  <p className="tnum text-[12.5px] text-slate-200">{formatMoney(outflow)}</p>
                </div>
                <div className="w-[104px] text-right">
                  <p className="text-[10px] uppercase tracking-wide text-slate-500">Balance</p>
                  <p className="tnum text-[12.5px] font-medium text-white">{formatMoney(account.balanceCents)}</p>
                </div>
                <Link
                  href={`/accounts/${account.id}`}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-muted transition hover:border-white/20 hover:text-white"
                  aria-label={`Open ${account.name}`}
                >
                  <Icon name="chevron-right" className="h-4 w-4" />
                </Link>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="panel p-5">
          <p className="text-[11px] uppercase tracking-[0.14em] text-slate-500">Savings rate</p>
          <p className="tnum mt-2 text-2xl font-semibold text-white">
            {(db.accounts.find((a) => a.aprBps)?.aprBps ?? 0) / 100}% APY
          </p>
          <p className="mt-1 text-[12px] text-muted">
            Interest is added each month on your high-yield savings balance.
          </p>
        </div>
        <div className="panel p-5">
          <p className="text-[11px] uppercase tracking-[0.14em] text-slate-500">Account protection</p>
          <p className="mt-2 text-[13px] text-slate-200">Cards can be frozen at any time</p>
          <p className="mt-1 text-[12px] text-muted">
            Freeze a card on the Cards page to stop new payments at once.
          </p>
        </div>
      </div>
    </div>
  );
}
