import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { authOptions } from "@/lib/auth";
import { dashboards } from "@/lib/dashboards";
import { SignOutButton } from "./sign-out-button";

export default async function DashboardPicker() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  return (
    <main className="flex-1 bg-slate-50 px-6 py-12">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-slate-500">Welcome, {session.user?.name}</p>
            <h1 className="mt-1 text-3xl font-semibold text-slate-900">Choose a dashboard</h1>
          </div>
          <SignOutButton />
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {dashboards.map((d) => (
            <Link
              key={d.slug}
              href={`/dashboard/${d.slug}`}
              className="group relative overflow-hidden rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div
                className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${d.accent}`}
              />
              <h2 className="text-lg font-semibold text-slate-900">{d.title}</h2>
              <p className="mt-2 text-sm text-slate-500">{d.description}</p>
              <span className="mt-6 inline-block text-sm font-medium text-slate-900 group-hover:underline">
                Open →
              </span>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
