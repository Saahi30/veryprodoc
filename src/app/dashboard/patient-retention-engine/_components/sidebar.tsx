"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const BASE = "/dashboard/patient-retention-engine";

const nav = [
  { label: "Dashboard", href: BASE, icon: "▦" },
  { label: "Patients", href: `${BASE}/patients`, icon: "◉" },
  { label: "Conversations", href: `${BASE}/conversations`, icon: "✉" },
  { label: "Appointments", href: `${BASE}/appointments`, icon: "◷" },
  { label: "Contacts", href: `${BASE}/contacts`, icon: "☏" },
  { label: "Promotions", href: `${BASE}/promotions`, icon: "★" },
  { label: "Settings", href: `${BASE}/settings`, icon: "⚙" },
  { label: "Help & Support", href: `${BASE}/help`, icon: "?" },
  { label: "Feedbacks", href: `${BASE}/feedbacks`, icon: "♡" },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-slate-200 bg-white">
      <div className="flex h-16 items-center gap-2 border-b border-slate-200 px-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-purple-600 text-sm font-bold text-white">
          V
        </div>
        <div>
          <div className="text-sm font-semibold text-slate-900">VeryProDoc</div>
          <div className="text-[10px] uppercase tracking-wide text-slate-400">
            Multispeciality
          </div>
        </div>
      </div>

      <div className="px-4 py-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-700">Get Started</span>
            <span className="text-slate-400">0%</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
            <div className="h-full w-0 rounded-full bg-violet-500" />
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-0.5 px-3">
        {nav.map((item) => {
          const active =
            item.href === BASE
              ? pathname === BASE
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                active
                  ? "bg-violet-50 text-violet-700"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <span className="w-4 text-center text-slate-400">{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="m-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-violet-600 text-xs font-bold text-white">
            CA
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-900">Care Agent</div>
            <div className="text-[10px] uppercase tracking-wide text-slate-400">
              Care Agent
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
