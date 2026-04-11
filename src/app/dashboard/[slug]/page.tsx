import Link from "next/link";
import { getDashboard } from "@/lib/dashboards";

const stats = [
  { label: "Active patients", value: "0", accent: "text-emerald-600" },
  { label: "At risk", value: "0", accent: "text-amber-600" },
  { label: "Churned (30d)", value: "0", accent: "text-rose-600" },
  { label: "Retention rate", value: "—", accent: "text-violet-600" },
];

export default async function Overview({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const dash = getDashboard(slug)!;

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex items-center gap-2 text-slate-900">
        <div className="h-6 w-1 rounded bg-violet-600" />
        <h1 className="text-2xl font-semibold">Dashboard</h1>
      </div>
      <p className="mt-1 text-sm text-slate-500">{dash.title} overview</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-2xl border border-slate-200 bg-white p-5"
          >
            <div className="text-xs font-medium uppercase tracking-wide text-slate-400">
              {s.label}
            </div>
            <div className={`mt-2 text-3xl font-semibold ${s.accent}`}>
              {s.value}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900">Get started</h2>
        <p className="mt-1 text-sm text-slate-500">
          Add your first patient to start tracking retention.
        </p>
        <Link
          href={`/dashboard/${slug}/patients`}
          className="mt-4 inline-block rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          Manage patients →
        </Link>
      </div>
    </div>
  );
}
