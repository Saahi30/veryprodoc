"use client";

import { useEffect, useMemo, useState } from "react";
import type {
  Appointment,
  AppointmentCategory,
  AppointmentStatus,
} from "@/lib/appointments";

const STATUS_OPTIONS: AppointmentStatus[] = [
  "New",
  "Ongoing",
  "Completed",
  "Cancelled",
  "Delayed",
  "No Show",
];

const TYPE_OPTIONS = ["Consultation", "Surgery", "Checkup", "Therapy"];
const CATEGORY_OPTIONS: AppointmentCategory[] = [
  "Initial Appointment",
  "Followup Appointment",
];

type NewAppt = {
  name: string;
  phone: string;
  appointmentDate: string;
  appointmentWith: string;
  status: AppointmentStatus;
  appointmentType: string;
  category: AppointmentCategory;
};

const emptyForm: NewAppt = {
  name: "",
  phone: "",
  appointmentDate: "",
  appointmentWith: "",
  status: "New",
  appointmentType: "Consultation",
  category: "Initial Appointment",
};

const statusStyles: Record<AppointmentStatus, string> = {
  New: "bg-sky-50 text-sky-700 ring-sky-200",
  Ongoing: "bg-violet-50 text-violet-700 ring-violet-200",
  Completed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  Cancelled: "bg-rose-50 text-rose-700 ring-rose-200",
  Delayed: "bg-amber-50 text-amber-700 ring-amber-200",
  "No Show": "bg-slate-100 text-slate-700 ring-slate-200",
};

export function AppointmentsClient() {
  const [items, setItems] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilters, setStatusFilters] = useState<Set<AppointmentStatus>>(new Set());
  const [typeFilters, setTypeFilters] = useState<Set<string>>(new Set());
  const [categoryFilter, setCategoryFilter] = useState<"All" | AppointmentCategory>(
    "All"
  );
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState<NewAppt>(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openStatus = { "Appointment Type": true, "Appointment Category": true };
  void openStatus;

  async function load() {
    setLoading(true);
    const res = await fetch("/api/appointments");
    const data = await res.json();
    setItems(data.appointments ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  const activeFilterCount =
    statusFilters.size + typeFilters.size + (categoryFilter !== "All" ? 1 : 0);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((a) => {
      if (q && !(
        a.name.toLowerCase().includes(q) ||
        a.phone.toLowerCase().includes(q) ||
        a.appointmentWith.toLowerCase().includes(q)
      )) return false;
      if (statusFilters.size && !statusFilters.has(a.status)) return false;
      if (typeFilters.size && !typeFilters.has(a.appointmentType)) return false;
      if (categoryFilter !== "All" && a.category !== categoryFilter) return false;
      return true;
    });
  }, [items, search, statusFilters, typeFilters, categoryFilter]);

  function toggleStatus(s: AppointmentStatus) {
    setStatusFilters((prev) => {
      const next = new Set(prev);
      if (next.has(s)) next.delete(s);
      else next.add(s);
      return next;
    });
  }

  function toggleType(t: string) {
    setTypeFilters((prev) => {
      const next = new Set(prev);
      if (next.has(t)) next.delete(t);
      else next.add(t);
      return next;
    });
  }

  function clearFilters() {
    setStatusFilters(new Set());
    setTypeFilters(new Set());
    setCategoryFilter("All");
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const res = await fetch("/api/appointments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSubmitting(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Failed to add");
      return;
    }
    setForm(emptyForm);
    setShowAdd(false);
    load();
  }

  async function handleStatus(id: string, status: AppointmentStatus) {
    const res = await fetch(`/api/appointments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) load();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this appointment?")) return;
    const res = await fetch(`/api/appointments/${id}`, { method: "DELETE" });
    if (res.ok) load();
  }

  return (
    <div className="mx-auto max-w-[1400px]">
      <div className="flex items-center gap-2 text-slate-900">
        <div className="h-6 w-1 rounded bg-violet-600" />
        <div>
          <h1 className="text-2xl font-semibold">Appointments</h1>
          <p className="text-sm text-slate-500">Manage your appointments</p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="ml-auto rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          + Add New
        </button>
      </div>

      <div className="mt-6 grid grid-cols-[280px_1fr] gap-6">
        {/* Filter sidebar */}
        <aside className="rounded-2xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 p-4">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-900">Filters</span>
              {activeFilterCount > 0 && (
                <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-medium text-violet-700">
                  {activeFilterCount}
                </span>
              )}
            </div>
            <button
              onClick={clearFilters}
              className="text-xs text-slate-400 hover:text-slate-600"
            >
              ✕
            </button>
          </div>

          <div className="border-b border-slate-200 p-4">
            <button className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100">
              ⊞ Save Filter
            </button>
          </div>

          <div className="p-4">
            <input
              placeholder="Search filters..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-slate-900 focus:bg-white"
            />
            {activeFilterCount > 0 && (
              <button
                onClick={clearFilters}
                className="mt-3 text-xs font-medium text-blue-600 hover:underline"
              >
                Clear all ({activeFilterCount})
              </button>
            )}
          </div>

          <Section title="Status" count={statusFilters.size}>
            {STATUS_OPTIONS.map((s) => (
              <CheckRow
                key={s}
                label={s}
                checked={statusFilters.has(s)}
                onChange={() => toggleStatus(s)}
              />
            ))}
          </Section>

          <Section title="Appointment Type" count={typeFilters.size}>
            {TYPE_OPTIONS.map((t) => (
              <CheckRow
                key={t}
                label={t}
                checked={typeFilters.has(t)}
                onChange={() => toggleType(t)}
              />
            ))}
          </Section>

          <Section title="Appointment Category" count={categoryFilter !== "All" ? 1 : 0}>
            <RadioRow
              label="All"
              checked={categoryFilter === "All"}
              onChange={() => setCategoryFilter("All")}
            />
            {CATEGORY_OPTIONS.map((c) => (
              <RadioRow
                key={c}
                label={c}
                checked={categoryFilter === c}
                onChange={() => setCategoryFilter(c)}
              />
            ))}
          </Section>
        </aside>

        {/* Main table */}
        <div className="rounded-2xl border border-slate-200 bg-white">
          <div className="flex items-center gap-3 border-b border-slate-200 p-4">
            <select className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700">
              <option>Name / Phone / Email</option>
            </select>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, phone, or email..."
              className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-slate-900 focus:bg-white"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Phone Number</th>
                  <th className="px-4 py-3 font-medium">Appointment Date</th>
                  <th className="px-4 py-3 font-medium">Appointment With</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Appointment Type</th>
                  <th className="px-4 py-3 font-medium">Create On</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-slate-400">
                      Loading…
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-16 text-center">
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                        ∅
                      </div>
                      <div className="mt-3 text-sm text-slate-400">No data</div>
                    </td>
                  </tr>
                ) : (
                  filtered.map((a) => (
                    <tr
                      key={a.id}
                      className="border-b border-slate-100 hover:bg-slate-50"
                    >
                      <td className="px-4 py-3 font-medium text-slate-900">{a.name}</td>
                      <td className="px-4 py-3 text-slate-700">{a.phone}</td>
                      <td className="px-4 py-3 text-slate-700">
                        {new Date(a.appointmentDate).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-slate-700">{a.appointmentWith}</td>
                      <td className="px-4 py-3">
                        <select
                          value={a.status}
                          onChange={(e) =>
                            handleStatus(a.id, e.target.value as AppointmentStatus)
                          }
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${statusStyles[a.status]}`}
                        >
                          {STATUS_OPTIONS.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{a.appointmentType}</td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {new Date(a.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => handleDelete(a.id)}
                          className="text-xs font-medium text-rose-600 hover:underline"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showAdd && (
        <Modal onClose={() => setShowAdd(false)} title="Add appointment">
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Patient name">
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                />
              </Field>
              <Field label="Phone">
                <input
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Appointment date">
                <input
                  type="datetime-local"
                  required
                  value={form.appointmentDate}
                  onChange={(e) =>
                    setForm({ ...form, appointmentDate: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                />
              </Field>
              <Field label="Appointment with">
                <input
                  required
                  placeholder="DR. NAME"
                  value={form.appointmentWith}
                  onChange={(e) =>
                    setForm({ ...form, appointmentWith: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                />
              </Field>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <Field label="Status">
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as AppointmentStatus })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </Field>
              <Field label="Type">
                <select
                  value={form.appointmentType}
                  onChange={(e) =>
                    setForm({ ...form, appointmentType: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                >
                  {TYPE_OPTIONS.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </Field>
              <Field label="Category">
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      category: e.target.value as AppointmentCategory,
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                >
                  {CATEGORY_OPTIONS.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </Field>
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {submitting ? "Saving…" : "Create appointment"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function Section({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <div className="border-t border-slate-200 p-4">
      <div className="flex items-center justify-between text-sm font-medium text-slate-900">
        <div className="flex items-center gap-2">
          {title}
          {count > 0 && (
            <span className="rounded-full bg-violet-100 px-1.5 py-0.5 text-[10px] font-medium text-violet-700">
              {count}
            </span>
          )}
        </div>
      </div>
      <div className="mt-3 space-y-2">{children}</div>
    </div>
  );
}

function CheckRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="flex items-center gap-2 text-xs text-slate-700">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="h-4 w-4 rounded border-slate-300"
      />
      {label}
    </label>
  );
}

function RadioRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="flex items-center gap-2 text-xs text-slate-700">
      <input
        type="radio"
        checked={checked}
        onChange={onChange}
        className="h-4 w-4 border-slate-300"
      />
      {label}
    </label>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}

function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            ✕
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}
