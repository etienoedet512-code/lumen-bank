import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { readUserDb, sortTransactions, currentMonthKey, monthKey } from "@/lib/store";
import { formatMoney } from "@/lib/format";
import { PageHeader } from "@/components/PageHeader";
import { TransactionList } from "@/components/TransactionList";
import { Icon } from "@/components/icons";
import AddMoneyForm from "./AddMoneyForm";

export default async function AccountPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const db = await readUserDb(user.id);
  const account = db.accounts.find((a) => a.id === id);
  if (!account) notFound();

  const transactions = sortTransactions(db.transactions.filter((t) => t.accountId === account.id));
  const monthTx = transactions.filter((t) => monthKey(t.date) === currentMonthKey());
  const inflow = monthTx.filter((t) => t.amountCents > 0).reduce((s, t) => s + t.amountCents, 0);
  const outflow = monthTx.filter((t) => t.amountCents < 0).reduce((s, t) => s + Math.abs(t.amountCents), 0);

  return (
    <div className="fade-in">
      <Link
        href="/accounts"
        className="mb-4 inline-flex items-center gap-1.5 text-[12px] text-muted transition hover:text-white"
      >
        <Icon name="chevron-right" className="h-3.5 w-3.5 rotate-180" />
        All accounts
      </Link>

      <PageHeader
        title={account.name}
        subtitle={`Account •••• ${account.number} · Routing 021000021`}
        action={{ href: "/transfers", label: "Transfer" }}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="account-emerald relative overflow-hidden rounded-2xl border border-white/10 p-6 lg:col-span-2">
          <p className="text-[11px] uppercase tracking-[0.16em] text-white/50">Available balance</p>
          <p className="tnum mt-2 text-[40px] font-semibold leading-none text-white">
            {formatMoney(account.balanceCents)}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-6 text-[12px] text-white/60">
            <span>
              <span className="block text-[10px] uppercase tracking-wide text-white/40">In this month</span>
              <span className="tnum mt-0.5 block text-[13px] text-white/90">{formatMoney(inflow)}</span>
            </span>
            <span>
              <span className="block text-[10px] uppercase tracking-wide text-white/40">Out this month</span>
              <span className="tnum mt-0.5 block text-[13px] text-white/90">{formatMoney(outflow)}</span>
            </span>
            <span>
              <span className="block text-[10px] uppercase tracking-wide text-white/40">Type</span>
              <span className="mt-0.5 block text-[13px] capitalize text-white/90">{account.kind}</span>
            </span>
          </div>
        </div>

        <div className="space-y-4">
          <AddMoneyForm accountId={account.id} />

          <div className="panel p-5">
            <h2 className="text-[13px] font-semibold text-white">Transfer details</h2>
            <dl className="mt-4 space-y-3 text-[12.5px]">
              {[
                ["Account number", `•••• ${account.number}`],
                ["Routing number", "021000021"],
                ["Currency", account.currency],
                ["Holder", user.name],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between">
                  <dt className="text-muted">{label}</dt>
                  <dd className="text-slate-200">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4 rounded-xl border border-brand/15 bg-brand/[0.06] p-3 text-[11.5px] leading-relaxed text-brand/90">
              Use these details to receive money from another bank.
            </div>
          </div>
        </div>
      </div>

      <div className="panel mt-6 p-5 sm:p-6">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-[15px] font-semibold text-white">Activity</h2>
          <span className="text-[11.5px] text-muted">{transactions.length} transactions</span>
        </div>
        <TransactionList
          transactions={transactions}
          accounts={db.accounts}
          emptyLabel="This account has no activity yet."
        />
      </div>
    </div>
  );
}
