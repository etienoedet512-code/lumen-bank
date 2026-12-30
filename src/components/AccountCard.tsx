import Link from "next/link";
import type { Account } from "@/lib/types";
import { formatMoney } from "@/lib/format";
import { Icon } from "./icons";

const tintClass: Record<Account["tint"], string> = {
  emerald: "account-emerald",
  violet: "account-violet",
  amber: "account-amber",
};

export function AccountCard({ account, href }: { account: Account; href?: string }) {
  return (
    <Link
      href={href ?? `/accounts/${account.id}`}
      className={`group relative overflow-hidden rounded-2xl border border-white/10 p-5 transition hover:border-white/20 ${tintClass[account.tint]}`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/50">{account.kind}</p>
          <p className="mt-1 text-sm font-medium text-white/90">{account.name}</p>
        </div>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white/70 transition group-hover:text-white">
          <Icon name="wallet" className="h-4 w-4" />
        </span>
      </div>
      <p className="tnum mt-7 text-[26px] font-semibold text-white">{formatMoney(account.balanceCents)}</p>
      <div className="mt-3 flex items-center justify-between text-[11px] text-white/50">
        <span className="tracking-[0.18em]">•••• {account.number}</span>
        <span>
          {account.aprBps
            ? `${(account.aprBps / 100).toFixed(2)}% APY`
            : `${account.currency} · ${account.kind.charAt(0).toUpperCase()}${account.kind.slice(1)}`}
        </span>
      </div>
    </Link>
  );
}
