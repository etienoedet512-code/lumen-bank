import Link from "next/link";
import { Icon } from "./icons";

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: { href: string; label: string };
}) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-[26px]">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-2">
        {action && (
          <Link href={action.href} className="btn-primary">
            <Icon name="plus" className="h-4 w-4" />
            {action.label}
          </Link>
        )}
        <button className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-slate-300 transition hover:bg-white/[0.07]">
          <Icon name="bell" className="h-[18px] w-[18px]" />
        </button>
        <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-gradient-to-br from-violet-500/30 to-brand/20 text-xs font-semibold text-white">
          MC
        </span>
      </div>
    </header>
  );
}
