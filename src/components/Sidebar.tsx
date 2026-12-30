"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Icon, type IconName } from "./icons";

const items: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Overview", icon: "home" },
  { href: "/accounts", label: "Accounts", icon: "wallet" },
  { href: "/transfers", label: "Transfer", icon: "transfer" },
  { href: "/transactions", label: "Activity", icon: "list" },
  { href: "/cards", label: "Cards", icon: "card" },
  { href: "/payees", label: "Payees", icon: "users" },
];

export function Sidebar({ name, initials }: { name: string; initials: string }) {
  const pathname = usePathname();
  const router = useRouter();

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] flex-col border-r border-white/[0.06] bg-[#080e19]/80 px-5 py-7 backdrop-blur lg:flex">
        <Link href="/" className="flex items-center gap-3 px-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-emerald-600 text-[15px] font-bold text-[#052e22]">
            L
          </span>
          <span className="text-[17px] font-semibold tracking-tight">Lumen</span>
        </Link>

        <nav className="mt-9 flex flex-col gap-1">
          {items.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
                  active
                    ? "bg-white/[0.07] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                    : "text-muted hover:bg-white/[0.04] hover:text-slate-200"
                }`}
              >
                <span className={active ? "text-brand" : "text-slate-500 group-hover:text-slate-300"}>
                  <Icon name={item.icon} className="h-[18px] w-[18px]" />
                </span>
                {item.label}
                {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-brand" />}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto space-y-4">
          <div className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-3.5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/20 text-xs font-semibold text-violet-200">
                {initials}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium">{name}</p>
                <p className="text-[11px] text-muted">Personal account</p>
              </div>
            </div>
            <button
              onClick={signOut}
              className="mt-3 flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-[12px] text-muted transition hover:bg-white/[0.05] hover:text-slate-200"
            >
              <Icon name="logout" className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
          <p className="px-1 text-[10px] leading-relaxed text-slate-600">
            Lumen · Secure online banking
          </p>
        </div>
      </aside>

      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-white/10 bg-[#0a111d]/95 px-2 py-2 backdrop-blur lg:hidden">
        {items.slice(0, 5).map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-1 rounded-lg px-3 py-1.5 text-[10px] ${
                active ? "text-brand" : "text-slate-500"
              }`}
            >
              <Icon name={item.icon} className="h-5 w-5" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
