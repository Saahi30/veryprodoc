"use client";

import { useState } from "react";

type Message = {
  id: string;
  from: "them" | "me";
  text: string;
  time: string;
};

type Chat = {
  id: string;
  name: string;
  phone: string;
  lastDate: string;
  avatarColor: string;
  active: boolean;
  createdAt: string;
  reminders: number;
  messages: Message[];
  details: {
    displayName: string;
    createdAt: string;
  };
};

const seed: Chat[] = [
  {
    id: "1",
    name: "DR. MANISH PUTTEWAR",
    phone: "+91-9881837950",
    lastDate: "Apr 12 3:58 PM",
    avatarColor: "bg-rose-100 text-rose-700",
    active: false,
    createdAt: "18th Dec 2025",
    reminders: 19,
    details: { displayName: "DR. MANISH PUTTEWAR", createdAt: "18th Dec 2025" },
    messages: [
      {
        id: "m1",
        from: "them",
        text: "Dear Doctor,\nYou are invited to attend CME by Arihant Multispeciality Hospital.\n\n🗓 10 April 2026\n🕘 9 PM onwards\n📍 Hotel Hardeo, Sitabuldi, Nagpur\n\nWe look forward to your presence.\nReply YES to confirm.\n\n— Arihant Multispeciality Hospital",
        time: "3:58 PM",
      },
    ],
  },
  {
    id: "2",
    name: "DR. RAMESH",
    phone: "+91-9000000002",
    lastDate: "Apr 12 2:41 PM",
    avatarColor: "bg-sky-100 text-sky-700",
    active: true,
    createdAt: "10th Jan 2026",
    reminders: 3,
    details: { displayName: "DR. RAMESH", createdAt: "10th Jan 2026" },
    messages: [
      { id: "m1", from: "them", text: "Thanks for the update!", time: "2:41 PM" },
      { id: "m2", from: "me", text: "You're welcome, Doctor.", time: "2:42 PM" },
    ],
  },
  {
    id: "3",
    name: "DR. SUBOD",
    phone: "+91-9000000003",
    lastDate: "Apr 12 1:22 PM",
    avatarColor: "bg-emerald-100 text-emerald-700",
    active: true,
    createdAt: "5th Feb 2026",
    reminders: 7,
    details: { displayName: "DR. SUBOD", createdAt: "5th Feb 2026" },
    messages: [{ id: "m1", from: "them", text: "See you at the event.", time: "1:22 PM" }],
  },
  {
    id: "4",
    name: "Dr Dhananj",
    phone: "+91-9000000004",
    lastDate: "Apr 12 12:10 PM",
    avatarColor: "bg-amber-100 text-amber-700",
    active: false,
    createdAt: "12th Feb 2026",
    reminders: 1,
    details: { displayName: "Dr Dhananjay", createdAt: "12th Feb 2026" },
    messages: [
      { id: "m1", from: "them", text: "Hello I am a healthcare chatbot", time: "12:10 PM" },
    ],
  },
  {
    id: "5",
    name: "DR. DIPAK",
    phone: "+91-9000000005",
    lastDate: "Apr 11 6:02 PM",
    avatarColor: "bg-violet-100 text-violet-700",
    active: true,
    createdAt: "1st Mar 2026",
    reminders: 4,
    details: { displayName: "DR. DIPAK", createdAt: "1st Mar 2026" },
    messages: [{ id: "m1", from: "them", text: "Confirmed.", time: "6:02 PM" }],
  },
  {
    id: "6",
    name: "DR. SHIVAM",
    phone: "+91-9000000006",
    lastDate: "Apr 11 5:40 PM",
    avatarColor: "bg-teal-100 text-teal-700",
    active: true,
    createdAt: "8th Mar 2026",
    reminders: 2,
    details: { displayName: "DR. SHIVAM", createdAt: "8th Mar 2026" },
    messages: [{ id: "m1", from: "them", text: "On my way.", time: "5:40 PM" }],
  },
  {
    id: "7",
    name: "DR. UJJAWA",
    phone: "+91-9000000007",
    lastDate: "Apr 11 4:15 PM",
    avatarColor: "bg-pink-100 text-pink-700",
    active: false,
    createdAt: "14th Mar 2026",
    reminders: 0,
    details: { displayName: "DR. UJJAWAL", createdAt: "14th Mar 2026" },
    messages: [{ id: "m1", from: "them", text: "Will revert soon.", time: "4:15 PM" }],
  },
];

export function ConversationsClient() {
  const [chats, setChats] = useState<Chat[]>(seed);
  const [activeId, setActiveId] = useState<string>(seed[0].id);
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");

  const active = chats.find((c) => c.id === activeId)!;
  const filtered = chats.filter((c) =>
    c.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  function send() {
    if (!draft.trim()) return;
    const msg: Message = {
      id: crypto.randomUUID(),
      from: "me",
      text: draft.trim(),
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    setChats((prev) =>
      prev.map((c) =>
        c.id === activeId ? { ...c, messages: [...c.messages, msg] } : c
      )
    );
    setDraft("");
  }

  return (
    <div className="mx-auto max-w-[1400px]">
      <div className="flex items-center gap-2 text-slate-900">
        <div className="h-6 w-1 rounded bg-violet-600" />
        <div>
          <h1 className="text-2xl font-semibold">Conversations</h1>
          <p className="text-sm text-slate-500">WhatsApp</p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-[320px_1fr_300px] gap-0 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {/* Chat list */}
        <div className="border-r border-slate-200">
          <div className="p-4">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search chats by name or phone…"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-slate-900 focus:bg-white"
            />
            <div className="mt-3 text-xs font-medium uppercase tracking-wide text-slate-400">
              All Chats
            </div>
          </div>
          <div className="max-h-[560px] overflow-y-auto">
            {filtered.map((c) => (
              <button
                key={c.id}
                onClick={() => setActiveId(c.id)}
                className={`flex w-full items-center gap-3 border-b border-slate-100 px-4 py-3 text-left hover:bg-slate-50 ${
                  c.id === activeId ? "bg-violet-50/50" : ""
                }`}
              >
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold ${c.avatarColor}`}
                >
                  {c.name
                    .replace(/^DR\.?\s*/i, "")
                    .split(" ")
                    .map((s) => s[0])
                    .join("")
                    .slice(0, 2)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-slate-900">
                    {c.name}
                  </div>
                  <div className="truncate text-xs text-slate-500">{c.phone}</div>
                </div>
                <div className="text-[10px] text-slate-400">{c.lastDate}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Message thread */}
        <div className="flex min-h-[600px] flex-col bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2240%22><circle cx=%222%22 cy=%222%22 r=%221%22 fill=%22%23e5e7eb%22/></svg>')] bg-repeat">
          <div className="flex items-center justify-between border-b border-slate-200 bg-white/90 px-5 py-3 backdrop-blur">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold ${active.avatarColor}`}
              >
                {active.name
                  .replace(/^DR\.?\s*/i, "")
                  .split(" ")
                  .map((s) => s[0])
                  .join("")
                  .slice(0, 2)}
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-900">{active.name}</div>
                <div className="text-xs text-slate-500">{active.phone}</div>
              </div>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset ${
                active.active
                  ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                  : "bg-slate-100 text-slate-600 ring-slate-200"
              }`}
            >
              {active.active ? "Active" : "Inactive"}
            </span>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-6">
            {active.messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.from === "me" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[70%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-sm shadow-sm ${
                    m.from === "me"
                      ? "bg-emerald-500 text-white"
                      : "bg-white text-slate-800 ring-1 ring-slate-200"
                  }`}
                >
                  {m.text}
                  <div
                    className={`mt-1 text-[10px] ${
                      m.from === "me" ? "text-emerald-100" : "text-slate-400"
                    }`}
                  >
                    {m.time}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2 border-t border-slate-200 bg-white px-4 py-3">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
              placeholder="Type a message"
              className="flex-1 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm outline-none focus:border-slate-900 focus:bg-white"
            />
            <button
              onClick={send}
              className="rounded-full bg-emerald-500 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-600"
            >
              Send
            </button>
          </div>
        </div>

        {/* Contact details */}
        <div className="border-l border-slate-200 p-5">
          <div className="text-xs font-medium uppercase tracking-wide text-slate-400">
            Contact Details
          </div>
          <div className="mt-5 space-y-4 text-sm">
            <Detail label="Name" value={active.name} />
            <Detail label="Display name" value={active.details.displayName} />
            <Detail label="Phone" value={active.phone} />
            <Detail label="Created at" value={active.details.createdAt} />
            <Detail label="Reminders" value={String(active.reminders)} />
          </div>

          <div className="mt-8 text-xs font-medium uppercase tracking-wide text-slate-400">
            Active sessions
          </div>
          <div className="mt-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              ∅
            </div>
            <p className="mt-2 text-xs text-slate-400">No active sessions</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wide text-slate-400">{label}</div>
      <div className="mt-0.5 text-sm font-medium text-slate-900">{value}</div>
    </div>
  );
}
