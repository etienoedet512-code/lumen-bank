import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { readUserDb } from "@/lib/store";
import { formatMoney } from "@/lib/format";
import { PageHeader } from "@/components/PageHeader";
import CardControls from "./CardControls";

export default async function CardsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const db = await readUserDb(user.id);
  const accountNames = new Map(db.accounts.map((a) => [a.id, a.name]));
  const totalLimit = db.cards.reduce((s, c) => s + c.monthlyLimitCents, 0);
  const totalSpent = db.cards.reduce((s, c) => s + c.spentCents, 0);

  return (
    <div className="fade-in">
      <PageHeader title="Cards" subtitle="Freeze a card or change its monthly limit in real time." />

      <div className="panel mb-5 flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.14em] text-slate-500">Spent this month</p>
          <p className="tnum mt-1 text-lg font-semibold text-white">
            {formatMoney(totalSpent)}{" "}
            <span className="text-[12px] font-normal text-muted">of {formatMoney(totalLimit)}</span>
          </p>
        </div>
        <p className="max-w-xs text-[11.5px] leading-relaxed text-muted">
          Card controls apply at once. Spend over the limit is declined.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {db.cards.map((card) => (
          <CardControls
            key={card.id}
            card={card}
            accountName={accountNames.get(card.accountId) ?? "Account"}
            holder={user.name}
          />
        ))}
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        {[
          { label: "Fraud monitoring", text: "Every purchase is scored in real time." },
          { label: "Virtual cards", text: "Use a separate number for online stores." },
          { label: "No FX fee", text: "Spend abroad at the standard rate." },
        ].map((item) => (
          <div key={item.label} className="panel p-4">
            <p className="text-[12.5px] font-medium text-slate-200">{item.label}</p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{item.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
