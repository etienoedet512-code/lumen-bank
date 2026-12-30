import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import RegisterForm from "./RegisterForm";

export default async function RegisterPage() {
  const user = await getSessionUser();
  if (user) redirect("/");

  return (
    <main className="flex min-h-screen flex-col lg:flex-row">
      <section className="relative hidden flex-1 overflow-hidden border-r border-white/[0.06] lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="absolute inset-0 bg-[radial-gradient(700px_500px_at_20%_10%,rgba(52,211,153,0.18),transparent_60%),radial-gradient(600px_500px_at_90%_90%,rgba(139,92,246,0.2),transparent_60%)]" />
        <div className="relative flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-emerald-600 text-base font-bold text-[#052e22]">
            L
          </span>
          <span className="text-lg font-semibold tracking-tight">Lumen</span>
        </div>

        <div className="relative max-w-md">
          <h2 className="text-4xl font-semibold leading-[1.15] tracking-tight text-white">
            Banking that keeps you in the clear.
          </h2>
          <p className="mt-5 text-[15px] leading-relaxed text-slate-400">
            One view of every account, card and payment. Move money in seconds and see where it goes.
          </p>
          <div className="mt-10 grid grid-cols-3 gap-3">
            {[
              { value: "$0", label: "Monthly fees" },
              { value: "4.20%", label: "Savings APY" },
              { value: "24/7", label: "Support" },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
                <p className="text-lg font-semibold text-white">{stat.value}</p>
                <p className="mt-0.5 text-[11px] text-slate-500">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="relative flex items-center gap-2 text-[11px] text-slate-600">
          <span className="h-1.5 w-1.5 rounded-full bg-brand" />
          Secure online banking · 256-bit encryption
        </p>
      </section>

      <section className="flex flex-1 items-center justify-center px-5 py-12 sm:px-10">
        <RegisterForm />
      </section>
    </main>
  );
}
