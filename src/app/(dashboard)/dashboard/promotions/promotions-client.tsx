"use client";

import { useCallback, useEffect, useState } from "react";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface Template {
  id: string;
  name: string;
  category: "MARKETING" | "AUTHENTICATION" | "UTILITY";
  status: "APPROVED" | "PENDING_APPROVAL" | "REJECTED";
  language: string;
  createdAt: string;
}

interface Broadcast {
  id: string;
  name: string;
  channel: "WHATSAPP" | "VOICE";
  scheduledAt: string | null;
  contactCount: number;
  sentCount: number;
  deliveredCount: number;
  readCount: number;
  failedCount: number;
  status: "DRAFT" | "SCHEDULED" | "SENDING" | "COMPLETED" | "FAILED";
  template?: { id: string; name: string; category: string; status?: string } | null;
  createdBy?: { id: string; name: string } | null;
}

interface AnalyticsItem {
  id: string;
  name: string;
  channel: string;
  totalContacts: number;
  sentPercent: number;
  deliveredPercent: number;
  readPercent: number;
  failedCount: number;
  status: string;
  scheduledAt: string | null;
}

interface ReEngagementRule {
  id: string;
  templateName: string;
  engagedTemplate?: { id: string; name: string } | null;
  notEngagedTemplate?: { id: string; name: string } | null;
  delayMinutes: number;
  engagementOption: string | null;
  startDate: string | null;
  endDate: string | null;
  isActive: boolean;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const categoryColors: Record<string, string> = {
  MARKETING: "bg-green-100 text-green-800",
  AUTHENTICATION: "bg-blue-100 text-blue-800",
  UTILITY: "bg-purple-100 text-purple-800",
};

const templateStatusColors: Record<string, string> = {
  APPROVED: "bg-green-100 text-green-800",
  PENDING_APPROVAL: "bg-yellow-100 text-yellow-800",
  REJECTED: "bg-red-100 text-red-800",
};

const broadcastStatusColors: Record<string, string> = {
  DRAFT: "bg-gray-100 text-gray-800",
  SCHEDULED: "bg-blue-100 text-blue-800",
  SENDING: "bg-yellow-100 text-yellow-800",
  COMPLETED: "bg-green-100 text-green-800",
  FAILED: "bg-red-100 text-red-800",
};

const voiceStatusColors: Record<string, string> = {
  SCHEDULED: "bg-blue-100 text-blue-700",
  COMPLETED: "bg-green-100 text-green-700",
  BUSY: "bg-yellow-100 text-yellow-700",
  "NO ANSWER": "bg-orange-100 text-orange-700",
  FAILED: "bg-red-100 text-red-700",
};

function formatDelay(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return "-";
  return new Date(dateStr).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDateRange(start: string | null, end: string | null): string {
  if (!start && !end) return "-";
  const s = start
    ? new Date(start).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : "...";
  const e = end
    ? new Date(end).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : "...";
  return `${s} - ${e}`;
}

// ---------------------------------------------------------------------------
// Progress Ring Component
// ---------------------------------------------------------------------------

function ProgressRing({
  percent,
  label,
  color,
  size = 80,
}: {
  percent: number;
  label: string;
  color: string;
  size?: number;
}) {
  const strokeWidth = 6;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percent / 100) * circumference;

  return (
    <div className="flex flex-col items-center gap-1">
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#e5e7eb"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-500"
        />
      </svg>
      <span className="text-sm font-semibold">{percent}%</span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Badge Component
// ---------------------------------------------------------------------------

function Badge({ text, className }: { text: string; className: string }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${className}`}>
      {text}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Tab Component
// ---------------------------------------------------------------------------

function TabBar({
  tabs,
  active,
  onChange,
}: {
  tabs: string[];
  active: string;
  onChange: (tab: string) => void;
}) {
  return (
    <div className="flex border-b border-border">
      {tabs.map((tab) => (
        <button
          key={tab}
          onClick={() => onChange(tab)}
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            active === tab
              ? "border-b-2 border-primary text-primary"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {tab}
        </button>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Pagination Component
// ---------------------------------------------------------------------------

function PaginationControls({
  pagination,
  onPageChange,
}: {
  pagination: Pagination;
  onPageChange: (page: number) => void;
}) {
  return (
    <div className="flex items-center justify-between pt-4">
      <span className="text-sm text-muted-foreground">
        {pagination.total} {pagination.total === 1 ? "item" : "items"}
      </span>
      <div className="flex gap-2">
        <button
          disabled={pagination.page <= 1}
          onClick={() => onPageChange(pagination.page - 1)}
          className="px-3 py-1 text-sm border rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-muted"
        >
          Previous
        </button>
        <span className="px-3 py-1 text-sm">
          Page {pagination.page} of {pagination.totalPages}
        </span>
        <button
          disabled={pagination.page >= pagination.totalPages}
          onClick={() => onPageChange(pagination.page + 1)}
          className="px-3 py-1 text-sm border rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-muted"
        >
          Next
        </button>
      </div>
    </div>
  );
}

// ===========================================================================
// Sub-tab: Templates
// ===========================================================================

function TemplatesTab() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const fetchTemplates = useCallback(
    async (page: number) => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ page: String(page), limit: "10" });
        if (categoryFilter) params.set("category", categoryFilter);
        if (statusFilter) params.set("status", statusFilter);
        const res = await fetch(`/api/crm/promotions/templates?${params}`);
        const json = await res.json();
        if (json.success) {
          setTemplates(json.data.templates);
          setPagination(json.data.pagination);
        }
      } catch (err) {
        console.error("Failed to fetch templates", err);
      } finally {
        setLoading(false);
      }
    },
    [categoryFilter, statusFilter]
  );

  useEffect(() => {
    fetchTemplates(1);
  }, [fetchTemplates]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="border rounded-md px-3 py-1.5 text-sm bg-background"
        >
          <option value="">All Categories</option>
          <option value="MARKETING">Marketing</option>
          <option value="AUTHENTICATION">Authentication</option>
          <option value="UTILITY">Utility</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border rounded-md px-3 py-1.5 text-sm bg-background"
        >
          <option value="">All Statuses</option>
          <option value="APPROVED">Approved</option>
          <option value="PENDING_APPROVAL">Pending</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>

      {loading ? (
        <div className="py-12 text-center text-muted-foreground">Loading templates...</div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="text-left px-4 py-3 font-medium">Name</th>
                  <th className="text-left px-4 py-3 font-medium">Category</th>
                  <th className="text-left px-4 py-3 font-medium">Status</th>
                  <th className="text-left px-4 py-3 font-medium">Language</th>
                </tr>
              </thead>
              <tbody>
                {templates.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                      No templates found.
                    </td>
                  </tr>
                ) : (
                  templates.map((t) => (
                    <tr key={t.id} className="border-b hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 font-medium">{t.name}</td>
                      <td className="px-4 py-3">
                        <Badge text={t.category} className={categoryColors[t.category] || ""} />
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          text={t.status === "PENDING_APPROVAL" ? "PENDING" : t.status}
                          className={templateStatusColors[t.status] || ""}
                        />
                      </td>
                      <td className="px-4 py-3 uppercase">{t.language}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <PaginationControls
            pagination={pagination}
            onPageChange={(p) => fetchTemplates(p)}
          />
        </>
      )}
    </div>
  );
}

// ===========================================================================
// Sub-tab: Schedule Promotions (Broadcasts)
// ===========================================================================

function SchedulePromotionsTab() {
  const [broadcasts, setBroadcasts] = useState<Broadcast[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);

  const fetchBroadcasts = useCallback(async (page: number) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
        channel: "WHATSAPP",
      });
      const res = await fetch(`/api/crm/promotions/broadcasts?${params}`);
      const json = await res.json();
      if (json.success) {
        setBroadcasts(json.data.broadcasts);
        setPagination(json.data.pagination);
      }
    } catch (err) {
      console.error("Failed to fetch broadcasts", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBroadcasts(1);
  }, [fetchBroadcasts]);

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button className="px-4 py-2 text-sm font-medium text-white bg-primary rounded-md hover:bg-primary/90 transition-colors">
          + Add New Broadcast
        </button>
      </div>

      {loading ? (
        <div className="py-12 text-center text-muted-foreground">Loading broadcasts...</div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="text-left px-4 py-3 font-medium">Broadcast Name</th>
                  <th className="text-left px-4 py-3 font-medium">Scheduled Time</th>
                  <th className="text-left px-4 py-3 font-medium">No of Contacts</th>
                  <th className="text-left px-4 py-3 font-medium">Status</th>
                  <th className="text-left px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {broadcasts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                      No broadcasts found.
                    </td>
                  </tr>
                ) : (
                  broadcasts.map((b) => (
                    <tr key={b.id} className="border-b hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 font-medium">{b.name}</td>
                      <td className="px-4 py-3">{formatDate(b.scheduledAt)}</td>
                      <td className="px-4 py-3">{b.contactCount}</td>
                      <td className="px-4 py-3">
                        <Badge text={b.status} className={broadcastStatusColors[b.status] || ""} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <button className="text-xs text-blue-600 hover:underline">Edit</button>
                          <button className="text-xs text-red-600 hover:underline">Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <PaginationControls
            pagination={pagination}
            onPageChange={(p) => fetchBroadcasts(p)}
          />
        </>
      )}
    </div>
  );
}

// ===========================================================================
// Sub-tab: Analytics (WhatsApp)
// ===========================================================================

function WhatsAppAnalyticsTab() {
  const [analytics, setAnalytics] = useState<AnalyticsItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetch_() {
      try {
        const res = await fetch("/api/crm/promotions/analytics?channel=WHATSAPP");
        const json = await res.json();
        if (json.success) {
          setAnalytics(json.data);
        }
      } catch (err) {
        console.error("Failed to fetch analytics", err);
      } finally {
        setLoading(false);
      }
    }
    fetch_();
  }, []);

  if (loading) {
    return <div className="py-12 text-center text-muted-foreground">Loading analytics...</div>;
  }

  if (analytics.length === 0) {
    return <div className="py-12 text-center text-muted-foreground">No analytics data available.</div>;
  }

  return (
    <div className="space-y-6">
      {analytics.map((item) => (
        <div
          key={item.id}
          className="rounded-lg border p-6 flex flex-col sm:flex-row items-start sm:items-center gap-6"
        >
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-semibold truncate">{item.name}</h3>
            <p className="text-xs text-muted-foreground mt-1">
              {item.totalContacts} contacts
            </p>
            <Badge
              text={item.status}
              className={broadcastStatusColors[item.status] || "bg-gray-100 text-gray-700"}
            />
          </div>
          <div className="flex items-center gap-8">
            <ProgressRing percent={item.sentPercent} label="Sent" color="#22c55e" />
            <ProgressRing percent={item.deliveredPercent} label="Delivered" color="#3b82f6" />
            <ProgressRing percent={item.readPercent} label="Read" color="#a855f7" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ===========================================================================
// Sub-tab: Re-Engagement
// ===========================================================================

function ReEngagementTab() {
  const [rules, setRules] = useState<ReEngagementRule[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetch_() {
      try {
        const res = await fetch("/api/crm/promotions/re-engagement");
        const json = await res.json();
        if (json.success) {
          setRules(json.data);
        }
      } catch (err) {
        console.error("Failed to fetch re-engagement rules", err);
      } finally {
        setLoading(false);
      }
    }
    fetch_();
  }, []);

  if (loading) {
    return <div className="py-12 text-center text-muted-foreground">Loading re-engagement rules...</div>;
  }

  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b bg-muted/50">
            <th className="text-left px-4 py-3 font-medium">Template Name</th>
            <th className="text-left px-4 py-3 font-medium">Re-Engage (Engaged)</th>
            <th className="text-left px-4 py-3 font-medium">Re-Engage (Not Engaged)</th>
            <th className="text-left px-4 py-3 font-medium">Delay</th>
            <th className="text-left px-4 py-3 font-medium">Engagement Option</th>
            <th className="text-left px-4 py-3 font-medium">Date Range</th>
            <th className="text-left px-4 py-3 font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rules.length === 0 ? (
            <tr>
              <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                No re-engagement rules found.
              </td>
            </tr>
          ) : (
            rules.map((r) => (
              <tr key={r.id} className="border-b hover:bg-muted/30 transition-colors">
                <td className="px-4 py-3 font-medium">{r.templateName}</td>
                <td className="px-4 py-3">{r.engagedTemplate?.name || "-"}</td>
                <td className="px-4 py-3">{r.notEngagedTemplate?.name || "-"}</td>
                <td className="px-4 py-3 font-mono">{formatDelay(r.delayMinutes)}</td>
                <td className="px-4 py-3">{r.engagementOption || "-"}</td>
                <td className="px-4 py-3 text-xs">{formatDateRange(r.startDate, r.endDate)}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <button className="text-xs text-blue-600 hover:underline">Edit</button>
                    <button className="text-xs text-red-600 hover:underline">Delete</button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

// ===========================================================================
// Voice Sub-tab: Promotions
// ===========================================================================

function VoicePromotionsTab() {
  const [broadcasts, setBroadcasts] = useState<Broadcast[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);

  const fetchBroadcasts = useCallback(async (page: number) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
        channel: "VOICE",
      });
      const res = await fetch(`/api/crm/promotions/broadcasts?${params}`);
      const json = await res.json();
      if (json.success) {
        setBroadcasts(json.data.broadcasts);
        setPagination(json.data.pagination);
      }
    } catch (err) {
      console.error("Failed to fetch voice broadcasts", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBroadcasts(1);
  }, [fetchBroadcasts]);

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button className="px-4 py-2 text-sm font-medium text-white bg-primary rounded-md hover:bg-primary/90 transition-colors">
          + Add New Promotion
        </button>
      </div>

      {loading ? (
        <div className="py-12 text-center text-muted-foreground">Loading voice promotions...</div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="text-left px-4 py-3 font-medium">Name</th>
                  <th className="text-left px-4 py-3 font-medium">Status</th>
                  <th className="text-left px-4 py-3 font-medium">Contacts Count</th>
                  <th className="text-left px-4 py-3 font-medium">Scheduled Time</th>
                  <th className="text-left px-4 py-3 font-medium">Options</th>
                </tr>
              </thead>
              <tbody>
                {broadcasts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                      No voice promotions found.
                    </td>
                  </tr>
                ) : (
                  broadcasts.map((b) => (
                    <tr key={b.id} className="border-b hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 font-medium">{b.name}</td>
                      <td className="px-4 py-3">
                        <Badge text={b.status} className={broadcastStatusColors[b.status] || ""} />
                      </td>
                      <td className="px-4 py-3">{b.contactCount}</td>
                      <td className="px-4 py-3">{formatDate(b.scheduledAt)}</td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <button className="text-xs text-blue-600 hover:underline">Edit</button>
                          <button className="text-xs text-red-600 hover:underline">Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <PaginationControls
            pagination={pagination}
            onPageChange={(p) => fetchBroadcasts(p)}
          />
        </>
      )}
    </div>
  );
}

// ===========================================================================
// Voice Sub-tab: Analytics
// ===========================================================================

function VoiceAnalyticsTab() {
  const [analytics, setAnalytics] = useState<AnalyticsItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetch_() {
      try {
        const res = await fetch("/api/crm/promotions/analytics?channel=VOICE");
        const json = await res.json();
        if (json.success) {
          setAnalytics(json.data);
        }
      } catch (err) {
        console.error("Failed to fetch voice analytics", err);
      } finally {
        setLoading(false);
      }
    }
    fetch_();
  }, []);

  if (loading) {
    return <div className="py-12 text-center text-muted-foreground">Loading voice analytics...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Status Legend */}
      <div className="flex flex-wrap items-center gap-4">
        {Object.entries(voiceStatusColors).map(([status, cls]) => (
          <div key={status} className="flex items-center gap-1.5">
            <span className={`w-3 h-3 rounded-full ${cls.replace(/text-\S+/, "")}`} />
            <span className="text-xs text-muted-foreground">{status}</span>
          </div>
        ))}
      </div>

      {analytics.length === 0 ? (
        <div className="py-12 text-center text-muted-foreground">No voice analytics data available.</div>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50">
                <th className="text-left px-4 py-3 font-medium">Broadcast Name</th>
                <th className="text-left px-4 py-3 font-medium">Total Contacts</th>
                <th className="text-left px-4 py-3 font-medium">Campaign Stats</th>
                <th className="text-left px-4 py-3 font-medium">Report</th>
              </tr>
            </thead>
            <tbody>
              {analytics.map((item) => (
                <tr key={item.id} className="border-b hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3 font-medium">{item.name}</td>
                  <td className="px-4 py-3">{item.totalContacts}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-muted-foreground">Sent:</span>
                        <span className="text-xs font-medium">{item.sentPercent}%</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-muted-foreground">Delivered:</span>
                        <span className="text-xs font-medium">{item.deliveredPercent}%</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-muted-foreground">Failed:</span>
                        <span className="text-xs font-medium">{item.failedCount}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <button className="text-xs text-blue-600 hover:underline">View Report</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ===========================================================================
// Main Promotions Client
// ===========================================================================

const CHANNEL_TABS = ["WhatsApp", "Voice"] as const;
const WHATSAPP_SUB_TABS = ["Templates", "Schedule Promotions", "Analytics", "Re-Engagement"] as const;
const VOICE_SUB_TABS = ["Promotions", "Analytics"] as const;

export function PromotionsClient() {
  const [channelTab, setChannelTab] = useState<string>("WhatsApp");
  const [whatsappSubTab, setWhatsappSubTab] = useState<string>("Templates");
  const [voiceSubTab, setVoiceSubTab] = useState<string>("Promotions");

  return (
    <div className="space-y-6">
      {/* Channel Tabs */}
      <TabBar
        tabs={[...CHANNEL_TABS]}
        active={channelTab}
        onChange={(tab) => setChannelTab(tab)}
      />

      {/* WhatsApp Channel */}
      {channelTab === "WhatsApp" && (
        <div className="space-y-6">
          <TabBar
            tabs={[...WHATSAPP_SUB_TABS]}
            active={whatsappSubTab}
            onChange={(tab) => setWhatsappSubTab(tab)}
          />

          {whatsappSubTab === "Templates" && <TemplatesTab />}
          {whatsappSubTab === "Schedule Promotions" && <SchedulePromotionsTab />}
          {whatsappSubTab === "Analytics" && <WhatsAppAnalyticsTab />}
          {whatsappSubTab === "Re-Engagement" && <ReEngagementTab />}
        </div>
      )}

      {/* Voice Channel */}
      {channelTab === "Voice" && (
        <div className="space-y-6">
          <TabBar
            tabs={[...VOICE_SUB_TABS]}
            active={voiceSubTab}
            onChange={(tab) => setVoiceSubTab(tab)}
          />

          {voiceSubTab === "Promotions" && <VoicePromotionsTab />}
          {voiceSubTab === "Analytics" && <VoiceAnalyticsTab />}
        </div>
      )}
    </div>
  );
}
