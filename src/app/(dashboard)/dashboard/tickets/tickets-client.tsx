"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Search,
  Plus,
  Filter,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Ticket,
  AlertCircle,
  Clock,
  CheckCircle2,
  AlertTriangle,
  X,
} from "lucide-react";

type TicketData = {
  id: string;
  subject: string;
  ticketNumber: string;
  status: string;
  priority: string;
  description: string | null;
  resolvedAt: string | null;
  createdAt: string;
  patient: { id: string; name: string; phone: string } | null;
  contact: { id: string; name: string; phone: string } | null;
  assignedTo: { id: string; name: string } | null;
};

type StatusCounts = {
  OPEN: number;
  IN_PROGRESS: number;
  ESCALATED: number;
  RESOLVED: number;
};

const STATUS_CONFIG: Record<
  string,
  { label: string; bg: string; text: string; icon: typeof AlertCircle; cardBorder: string }
> = {
  OPEN: {
    label: "Open",
    bg: "bg-blue-50",
    text: "text-blue-700",
    icon: AlertCircle,
    cardBorder: "border-blue-200",
  },
  IN_PROGRESS: {
    label: "In Progress",
    bg: "bg-amber-50",
    text: "text-amber-700",
    icon: Clock,
    cardBorder: "border-amber-200",
  },
  ESCALATED: {
    label: "Escalated",
    bg: "bg-red-50",
    text: "text-red-700",
    icon: AlertTriangle,
    cardBorder: "border-red-200",
  },
  RESOLVED: {
    label: "Resolved",
    bg: "bg-green-50",
    text: "text-green-700",
    icon: CheckCircle2,
    cardBorder: "border-green-200",
  },
};

const PRIORITY_CONFIG: Record<string, { bg: string; text: string }> = {
  LOW: { bg: "bg-gray-100", text: "text-gray-700" },
  MEDIUM: { bg: "bg-yellow-50", text: "text-yellow-700" },
  HIGH: { bg: "bg-orange-50", text: "text-orange-700" },
  URGENT: { bg: "bg-red-50", text: "text-red-700" },
};

export function TicketsClient() {
  const [tickets, setTickets] = useState<TicketData[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [statusCounts, setStatusCounts] = useState<StatusCounts>({
    OPEN: 0,
    IN_PROGRESS: 0,
    ESCALATED: 0,
    RESOLVED: 0,
  });

  // Create modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [formSubject, setFormSubject] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formPriority, setFormPriority] = useState("MEDIUM");
  const [saving, setSaving] = useState(false);

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        pageSize: "10",
      });
      if (search.trim()) params.set("search", search.trim());
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (priorityFilter !== "ALL") params.set("priority", priorityFilter);

      const res = await fetch(`/api/crm/tickets?${params}`);
      const json = await res.json();

      if (json.success) {
        setTickets(json.data.tickets);
        setTotal(json.data.total);
        setTotalPages(json.data.totalPages);
        setStatusCounts(json.data.statusCounts);
      }
    } catch (err) {
      console.error("Failed to fetch tickets:", err);
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, priorityFilter]);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, priorityFilter]);

  const handleCreate = async () => {
    if (!formSubject) return;
    setSaving(true);
    try {
      const res = await fetch("/api/crm/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: formSubject,
          description: formDescription || null,
          priority: formPriority,
        }),
      });
      if (res.ok) {
        setShowCreateModal(false);
        setFormSubject("");
        setFormDescription("");
        setFormPriority("MEDIUM");
        fetchTickets();
      }
    } catch (err) {
      console.error("Failed to create ticket:", err);
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      await fetch(`/api/crm/tickets/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      fetchTickets();
    } catch (err) {
      console.error("Failed to update ticket:", err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this ticket?")) return;
    try {
      await fetch(`/api/crm/tickets/${id}`, { method: "DELETE" });
      fetchTickets();
    } catch (err) {
      console.error("Failed to delete ticket:", err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Tickets</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage support tickets and issue tracking
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-4 w-4" />
          New Ticket
        </button>
      </div>

      {/* Status cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {(Object.keys(STATUS_CONFIG) as Array<keyof typeof STATUS_CONFIG>).map((key) => {
          const config = STATUS_CONFIG[key];
          const Icon = config.icon;
          const count = statusCounts[key as keyof StatusCounts] || 0;
          return (
            <button
              key={key}
              onClick={() => setStatusFilter(statusFilter === key ? "ALL" : key)}
              className={`rounded-lg border bg-card p-5 text-left transition-all hover:shadow-md ${
                statusFilter === key ? config.cardBorder + " ring-1 ring-offset-1" : "border-input"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className={`rounded-lg ${config.bg} p-2.5`}>
                  <Icon className={`h-5 w-5 ${config.text}`} />
                </div>
                <span className="text-2xl font-bold text-foreground">{count}</span>
              </div>
              <p className={`text-sm font-medium mt-3 ${config.text}`}>{config.label}</p>
            </button>
          );
        })}
      </div>

      {/* Search and filters */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by subject or ticket ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-input bg-background pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors ${
            showFilters || priorityFilter !== "ALL"
              ? "border-primary bg-primary/5 text-primary"
              : "border-input bg-background text-foreground hover:bg-accent"
          }`}
        >
          <Filter className="h-4 w-4" />
          Filters
        </button>
      </div>

      {showFilters && (
        <div className="rounded-lg border border-input bg-card p-4 space-y-3">
          <div>
            <span className="text-sm font-medium text-foreground">Priority</span>
            <div className="flex flex-wrap gap-2 mt-2">
              {["ALL", "LOW", "MEDIUM", "HIGH", "URGENT"].map((p) => (
                <button
                  key={p}
                  onClick={() => setPriorityFilter(p)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                    priorityFilter === p
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:bg-accent"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
          <div>
            <span className="text-sm font-medium text-foreground">Status</span>
            <div className="flex flex-wrap gap-2 mt-2">
              {["ALL", "OPEN", "IN_PROGRESS", "ESCALATED", "RESOLVED"].map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                    statusFilter === s
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:bg-accent"
                  }`}
                >
                  {s.replace("_", " ")}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tickets table */}
      <div className="rounded-lg border border-input bg-card overflow-hidden">
        <div className="px-4 py-3 border-b border-input">
          <h2 className="text-base font-semibold text-foreground">All Tickets</h2>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          </div>
        ) : tickets.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 px-4">
            <div className="rounded-full bg-muted p-4 mb-4">
              <Ticket className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-1">No tickets found</h3>
            <p className="text-sm text-muted-foreground mb-4">
              {search || statusFilter !== "ALL" || priorityFilter !== "ALL"
                ? "Try adjusting your search or filters"
                : "Get started by creating your first ticket"}
            </p>
            {!search && statusFilter === "ALL" && priorityFilter === "ALL" && (
              <button
                onClick={() => setShowCreateModal(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                <Plus className="h-4 w-4" />
                New Ticket
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-input bg-muted/50">
                    <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Patient
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Subject
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Ticket ID
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Status
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Priority
                    </th>
                    <th className="text-right px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-input">
                  {tickets.map((t) => {
                    const statusCfg = STATUS_CONFIG[t.status] || STATUS_CONFIG.OPEN;
                    const priorityCfg = PRIORITY_CONFIG[t.priority] || PRIORITY_CONFIG.MEDIUM;
                    return (
                      <tr key={t.id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3">
                          <div className="text-sm font-medium text-foreground">
                            {t.patient?.name || t.contact?.name || "Unassigned"}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {t.patient?.phone || t.contact?.phone || "-"}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-foreground max-w-xs truncate">
                          {t.subject}
                        </td>
                        <td className="px-4 py-3 text-sm font-mono text-muted-foreground">
                          {t.ticketNumber}
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={t.status}
                            onChange={(e) => handleStatusChange(t.id, e.target.value)}
                            className={`rounded-full px-2.5 py-1 text-xs font-medium border-0 cursor-pointer ${statusCfg.bg} ${statusCfg.text}`}
                          >
                            <option value="OPEN">Open</option>
                            <option value="IN_PROGRESS">In Progress</option>
                            <option value="ESCALATED">Escalated</option>
                            <option value="RESOLVED">Resolved</option>
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${priorityCfg.bg} ${priorityCfg.text}`}
                          >
                            {t.priority}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end">
                            <button
                              onClick={() => handleDelete(t.id)}
                              className="rounded-lg p-2 text-muted-foreground hover:text-red-600 hover:bg-red-50 transition-colors"
                              title="Delete"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between border-t border-input px-4 py-3">
              <p className="text-sm text-muted-foreground">
                Showing {(page - 1) * 10 + 1}-{Math.min(page * 10, total)} of {total} tickets
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="rounded-lg border border-input p-2 text-sm disabled:opacity-50 hover:bg-accent transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-sm text-foreground">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="rounded-lg border border-input p-2 text-sm disabled:opacity-50 hover:bg-accent transition-colors"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Create Ticket Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setShowCreateModal(false)}
          />
          <div className="relative bg-card rounded-xl border border-input shadow-xl w-full max-w-lg mx-4">
            <div className="flex items-center justify-between p-6 border-b border-input">
              <h2 className="text-lg font-semibold text-foreground">New Ticket</h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg p-1 hover:bg-muted transition-colors"
              >
                <X className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Subject <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formSubject}
                  onChange={(e) => setFormSubject(e.target.value)}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  placeholder="Brief description of the issue"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Description
                </label>
                <textarea
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  rows={4}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                  placeholder="Detailed description..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Priority</label>
                <select
                  value={formPriority}
                  onChange={(e) => setFormPriority(e.target.value)}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                </select>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 p-6 border-t border-input">
              <button
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg border border-input px-4 py-2.5 text-sm font-medium text-foreground hover:bg-accent transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                disabled={saving || !formSubject}
                className="rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
              >
                {saving ? "Creating..." : "Create Ticket"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
