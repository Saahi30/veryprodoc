"use client";

import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { dashboards } from "@/lib/dashboards";

export function Topbar({ userName }: { userName: string }) {
  const router = useRouter();
  const initials = userName
    .split(" ")
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="flex h-16 items-center gap-4 border-b border-slate-200 bg-white px-6">
      <select
        defaultValue="patient-retention-engine"
        onChange={(e) => router.push(`/dashboard/${e.target.value}`)}
        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-slate-900"
      >
        {dashboards.map((d) => (
          <option key={d.slug} value={d.slug}>
            {d.title}
          </option>
        ))}
      </select>

      <div className="relative flex-1 max-w-md">
        <input
          placeholder="Search"
          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 pl-9 text-sm outline-none focus:border-slate-900 focus:bg-white"
        />
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
          ⌕
        </span>
        <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] text-slate-500">
          ⌘K
        </kbd>
      </div>

      <div className="ml-auto flex items-center gap-3">
        <button className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 hover:bg-emerald-100">
          ♫
        </button>
        <div className="flex items-center gap-1 rounded-lg bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700">
          🛒 ₹4,845.98
        </div>
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-600 text-xs font-bold text-white hover:bg-violet-700"
          title="Sign out"
        >
          {initials}
        </button>
      </div>
    </header>
  );
}
