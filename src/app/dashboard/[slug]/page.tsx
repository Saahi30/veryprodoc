import { getServerSession } from "next-auth";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { authOptions } from "@/lib/auth";
import { dashboards, getDashboard } from "@/lib/dashboards";

export function generateStaticParams() {
  return dashboards.map((d) => ({ slug: d.slug }));
}

export default async function DashboardDetail({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  const { slug } = await params;
  const dash = getDashboard(slug);
  if (!dash) notFound();

  return (
    <main className="flex-1 bg-slate-50 px-6 py-12">
      <div className="mx-auto max-w-5xl">
        <Link href="/dashboard" className="text-sm text-slate-500 hover:underline">
          ← All dashboards
        </Link>
        <div className={`mt-4 h-1 w-24 rounded bg-gradient-to-r ${dash.accent}`} />
        <h1 className="mt-4 text-3xl font-semibold text-slate-900">{dash.title}</h1>
        <p className="mt-2 text-slate-500">{dash.description}</p>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200"
            >
              <div className="h-3 w-16 rounded bg-slate-200" />
              <div className="mt-4 h-8 w-24 rounded bg-slate-100" />
              <div className="mt-6 h-24 w-full rounded bg-slate-50" />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
