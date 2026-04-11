import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { Sidebar } from "./_components/sidebar";
import { Topbar } from "./_components/topbar";

export default async function RetentionLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  return (
    <div className="flex min-h-screen flex-1 bg-slate-50">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar userName={session.user?.name ?? "User"} />
        <div className="flex-1 overflow-y-auto px-8 py-6">{children}</div>
        <footer className="border-t border-slate-200 bg-white px-8 py-3 text-xs text-slate-400">
          © 2026 VeryProDoc · All rights reserved
        </footer>
      </div>
    </div>
  );
}
