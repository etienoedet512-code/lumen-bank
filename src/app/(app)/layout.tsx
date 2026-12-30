import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { Sidebar } from "@/components/Sidebar";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  return (
    <div className="min-h-screen">
      <Sidebar name={user.name} initials={user.initials} />
      <main className="mx-auto w-full max-w-[1240px] px-4 pb-24 pt-6 sm:px-7 lg:pb-12 lg:pl-[296px] lg:pr-8 lg:pt-9">
        {children}
      </main>
    </div>
  );
}
