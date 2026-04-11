"use client";

import { useEffect, useMemo, useState } from "react";
import type { Patient, PatientStatus } from "@/lib/patients";

type NewPatient = {
  name: string;
  phone: string;
  email: string;
  age: string;
  gender: "Male" | "Female" | "Other";
  location: string;
};

const emptyForm: NewPatient = {
  name: "",
  phone: "",
  email: "",
  age: "",
  gender: "Male",
  location: "",
};

const statusStyles: Record<PatientStatus, string> = {
  Active: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  "At Risk": "bg-amber-50 text-amber-700 ring-amber-200",
  Churned: "bg-rose-50 text-rose-700 ring-rose-200",
};

export function PatientsClient() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState<NewPatient>(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [viewing, setViewing] = useState<Patient | null>(null);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/patients");
    const data = await res.json();
    setPatients(data.patients ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q)
    );
  }, [patients, search]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const res = await fetch("/api/patients", {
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

  async function handleStatus(id: string, status: PatientStatus) {
    const res = await fetch(`/api/patients/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, lastContacted: new Date().toISOString() }),
    });
    if (res.ok) load();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this patient?")) return;
    const res = await fetch(`/api/patients/${id}`, { method: "DELETE" });
    if (res.ok) {
      if (viewing?.id === id) setViewing(null);
      load();
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex items-center gap-2 text-slate-900">
        <div className="h-6 w-1 rounded bg-violet-600" />
        <div>
          <h1 className="text-2xl font-semibold">Patients</h1>
          <p className="text-sm text-slate-500">Manage your patients</p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="ml-auto rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          + Add patient
        </button>
      </div>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center gap-3 border-b border-slate-200 p-4">
          <select className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700">
            <option>Name / Phone / Email</option>
          </select>
          <div className="relative flex-1">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, phone, or email..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-slate-900 focus:bg-white"
            />
          </div>
        </div>

        <div className="border-b border-slate-200 px-4 py-2 text-xs text-slate-500">
          ⌖ Filters
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3 font-medium">Patient</th>
                <th className="px-4 py-3 font-medium">Phone</th>
                <th className="px-4 py-3 font-medium">Age</th>
                <th className="px-4 py-3 font-medium">Gender</th>
                <th className="px-4 py-3 font-medium">Location</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Joined</th>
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
                filtered.map((p) => (
                  <tr key={p.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{p.name}</div>
                      <div className="text-xs text-slate-500">{p.email}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{p.phone}</td>
                    <td className="px-4 py-3 text-slate-700">{p.age}</td>
                    <td className="px-4 py-3 text-slate-700">{p.gender}</td>
                    <td className="px-4 py-3 text-slate-700">{p.location}</td>
                    <td className="px-4 py-3">
                      <select
                        value={p.status}
                        onChange={(e) =>
                          handleStatus(p.id, e.target.value as PatientStatus)
                        }
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${statusStyles[p.status]}`}
                      >
                        <option value="Active">Active</option>
                        <option value="At Risk">At Risk</option>
                        <option value="Churned">Churned</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {new Date(p.joined).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setViewing(p)}
                        className="mr-2 text-xs font-medium text-slate-700 hover:underline"
                      >
                        View
                      </button>
                      <button
                        onClick={() => handleDelete(p.id)}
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

      {showAdd && (
        <Modal onClose={() => setShowAdd(false)} title="Add patient">
          <form onSubmit={handleAdd} className="space-y-4">
            <Field label="Full name">
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
              />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Phone">
                <input
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                />
              </Field>
              <Field label="Email">
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                />
              </Field>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <Field label="Age">
                <input
                  type="number"
                  required
                  value={form.age}
                  onChange={(e) => setForm({ ...form, age: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                />
              </Field>
              <Field label="Gender">
                <select
                  value={form.gender}
                  onChange={(e) =>
                    setForm({ ...form, gender: e.target.value as NewPatient["gender"] })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                >
                  <option>Male</option>
                  <option>Female</option>
                  <option>Other</option>
                </select>
              </Field>
              <Field label="Location">
                <input
                  required
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                />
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
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {submitting ? "Saving…" : "Save patient"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {viewing && (
        <Modal onClose={() => setViewing(null)} title={viewing.name}>
          <dl className="space-y-3 text-sm">
            <Row label="Email" value={viewing.email} />
            <Row label="Phone" value={viewing.phone} />
            <Row label="Age" value={String(viewing.age)} />
            <Row label="Gender" value={viewing.gender} />
            <Row label="Location" value={viewing.location} />
            <Row label="Status" value={viewing.status} />
            <Row label="Joined" value={new Date(viewing.joined).toLocaleString()} />
            <Row
              label="Last contacted"
              value={
                viewing.lastContacted
                  ? new Date(viewing.lastContacted).toLocaleString()
                  : "—"
              }
            />
          </dl>
        </Modal>
      )}
    </div>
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

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-slate-100 pb-2 last:border-b-0">
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-medium text-slate-900">{value}</dd>
    </div>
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
        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600"
          >
            ✕
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}
