import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { readUserDb } from "@/lib/store";
import { PageHeader } from "@/components/PageHeader";
import AddPayeeForm from "./AddPayeeForm";
import { Icon } from "@/components/icons";

export default async function PayeesPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const db = await readUserDb(user.id);

  return (
    <div className="fade-in">
      <PageHeader
        title="Payees"
        subtitle="Saved people and businesses you send money to."
        action={{ href: "/transfers", label: "Send money" }}
      />

      <div className="grid gap-5 lg:grid-cols-5">
        <div className="panel overflow-hidden lg:col-span-3">
          <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
            <h2 className="text-[14px] font-semibold text-white">Saved payees</h2>
            <span className="text-[11.5px] text-muted">{db.payees.length} of 12</span>
          </div>
          <ul className="divide-y divide-white/[0.05]">
            {db.payees.map((payee) => {
              const initials = payee.name
                .split(" ")
                .map((p) => p[0])
                .slice(0, 2)
                .join("")
                .toUpperCase();
              return (
                <li key={payee.id} className="flex items-center gap-3.5 px-5 py-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-[11.5px] font-semibold text-slate-200">
                    {initials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-medium text-slate-100">{payee.name}</p>
                    <p className="truncate text-[11.5px] text-muted">
                      {payee.bank} · •••• {payee.accountNumber.slice(-4)}
                    </p>
                  </div>
                  <Link
                    href="/transfers"
                    className="flex items-center gap-1 rounded-lg border border-white/10 px-3 py-1.5 text-[11.5px] text-slate-300 transition hover:border-brand/40 hover:text-brand"
                  >
                    Send
                    <Icon name="chevron-right" className="h-3 w-3" />
                  </Link>
                </li>
              );
            })}
            {db.payees.length === 0 && (
              <li className="px-5 py-12 text-center text-[13px] text-muted">
                No payees yet. Add one to start sending money.
              </li>
            )}
          </ul>
        </div>

        <div className="panel h-fit p-5 sm:p-6 lg:col-span-2">
          <h2 className="text-[14px] font-semibold text-white">Add a payee</h2>
          <p className="mt-1 text-[12px] text-muted">
            New payees are ready to use as soon as you save them.
          </p>
          <div className="mt-5">
            <AddPayeeForm />
          </div>
        </div>
      </div>
    </div>
  );
}
