import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { readUserDb, sortTransactions } from "@/lib/store";
import { formatMoney } from "@/lib/format";
import { PageHeader } from "@/components/PageHeader";
import TransferForm from "./TransferForm";
import { Icon } from "@/components/icons";

export default async function TransfersPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const db = await readUserDb(user.id);
  const recent = sortTransactions(db.transactions.filter((t) => t.category === "Transfer")).slice(0, 5);

  return (
    <div className="fade-in">
      <PageHeader title="Move money" subtitle="Send money between your accounts or to a payee." />

      <div className="grid gap-5 lg:grid-cols-5">
        <div className="panel p-5 sm:p-6 lg:col-span-3">
          <TransferForm accounts={db.accounts} payees={db.payees} />
        </div>

        <div className="space-y-4 lg:col-span-2">
          <div className="panel p-5">
            <h2 className="text-[14px] font-semibold text-white">Transfer limits</h2>
            <dl className="mt-4 space-y-3 text-[12.5px]">
              <div className="flex items-center justify-between">
                <dt className="text-muted">Per transfer</dt>
                <dd className="text-slate-200">$50,000.00</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted">Arrival</dt>
                <dd className="text-slate-200">Instant</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted">Fee</dt>
                <dd className="text-brand">$0.00</dd>
              </div>
            </dl>
            <div className="mt-4 flex gap-2.5 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
              <span className="text-slate-400">
                <Icon name="shield" className="h-4 w-4" />
              </span>
              <p className="text-[11.5px] leading-relaxed text-muted">
                Transfers are protected by 256-bit encryption. Money moves between your accounts at once.
              </p>
            </div>
          </div>

          <div className="panel p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[14px] font-semibold text-white">Recent transfers</h2>
              <a href="/transactions?category=Transfer" className="text-[11.5px] text-muted hover:text-brand">
                All
              </a>
            </div>
            {recent.length === 0 ? (
              <p className="mt-4 text-[12px] text-muted">No transfers yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-white/[0.05]">
                {recent.map((t) => (
                  <li key={t.id} className="flex items-center gap-3 py-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.05] text-slate-300">
                      <Icon name="transfer" className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] text-slate-200">{t.merchant}</p>
                      <p className="text-[10.5px] text-muted">{t.reference}</p>
                    </div>
                    <span className="tnum text-[12px] text-slate-300">
                      {formatMoney(t.amountCents, { signed: true })}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
