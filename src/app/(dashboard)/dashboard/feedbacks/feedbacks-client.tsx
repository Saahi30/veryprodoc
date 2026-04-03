"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Search,
  Star,
  Users,
  TrendingUp,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  BarChart3,
  Clock,
  Share2,
} from "lucide-react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

type Feedback = {
  id: string;
  rating: number | null;
  comments: string | null;
  department: string | null;
  waitTime: number | null;
  replyGiven: boolean;
  actionRequired: boolean;
  createdAt: string;
  patient: { id: string; name: string; phone: string } | null;
  contact: { id: string; name: string; phone: string } | null;
};

type Schedule = {
  id: string;
  name: string;
  templateId: string | null;
  scheduledAt: string | null;
  isActive: boolean;
  contactListFilter: string | null;
  createdAt: string;
};

type Analytics = {
  overallSatisfaction: number;
  totalResponses: number;
  responseRate: number;
  actionRequired: number;
};

type DeptStat = { department: string; avgRating: number; count: number };
type TrendPoint = { month: string; avgRating: number; count: number };

type FeedbackResponse = {
  feedbacks: Feedback[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  analytics: Analytics;
  departmentStats: DeptStat[];
  performanceTrend: TrendPoint[];
  schedules: Schedule[];
  departments: string[];
};

const TABS = [
  { key: "feedback", label: "Feedback", icon: MessageSquare },
  { key: "analytics", label: "Analytics", icon: BarChart3 },
  { key: "schedule", label: "Schedule", icon: Clock },
  { key: "share", label: "Share", icon: Share2 },
] as const;

const RATING_OPTIONS = ["ALL", "1", "2", "3", "4", "5"];

export function FeedbacksClient() {
  const [activeTab, setActiveTab] = useState<string>("feedback");
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState<Analytics>({
    overallSatisfaction: 0,
    totalResponses: 0,
    responseRate: 0,
    actionRequired: 0,
  });
  const [departmentStats, setDepartmentStats] = useState<DeptStat[]>([]);
  const [performanceTrend, setPerformanceTrend] = useState<TrendPoint[]>([]);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);

  // Filters
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("ALL");
  const [ratingFilter, setRatingFilter] = useState("ALL");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const fetchFeedbacks = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        pageSize: "10",
      });
      if (search.trim()) params.set("search", search.trim());
      if (deptFilter !== "ALL") params.set("department", deptFilter);
      if (ratingFilter !== "ALL") params.set("rating", ratingFilter);
      if (dateFrom) params.set("dateFrom", dateFrom);
      if (dateTo) params.set("dateTo", dateTo);

      const res = await fetch(`/api/crm/feedbacks?${params}`);
      const json = await res.json();

      if (json.success) {
        const data = json.data as FeedbackResponse;
        setFeedbacks(data.feedbacks);
        setTotal(data.total);
        setTotalPages(data.totalPages);
        setAnalytics(data.analytics);
        setDepartmentStats(data.departmentStats);
        setPerformanceTrend(data.performanceTrend);
        setSchedules(data.schedules);
        setDepartments(data.departments);
      }
    } catch (err) {
      console.error("Failed to fetch feedbacks:", err);
    } finally {
      setLoading(false);
    }
  }, [page, search, deptFilter, ratingFilter, dateFrom, dateTo]);

  useEffect(() => {
    fetchFeedbacks();
  }, [fetchFeedbacks]);

  useEffect(() => {
    setPage(1);
  }, [search, deptFilter, ratingFilter, dateFrom, dateTo]);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const renderStars = (rating: number | null) => {
    if (rating === null) return <span className="text-xs text-muted-foreground">N/A</span>;
    return (
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            className={`h-3.5 w-3.5 ${
              i <= Math.round(Number(rating))
                ? "fill-yellow-400 text-yellow-400"
                : "text-gray-300"
            }`}
          />
        ))}
        <span className="ml-1 text-xs text-muted-foreground">{Number(rating).toFixed(1)}</span>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Feedbacks</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Monitor patient satisfaction and feedback analytics
        </p>
      </div>

      {/* Date range filter */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <label className="text-sm text-muted-foreground">From:</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-muted-foreground">To:</label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        {(dateFrom || dateTo) && (
          <button
            onClick={() => {
              setDateFrom("");
              setDateTo("");
            }}
            className="text-xs text-muted-foreground hover:text-foreground underline"
          >
            Clear dates
          </button>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-lg border border-input bg-card p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-yellow-50 p-2.5">
              <Star className="h-5 w-5 text-yellow-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Overall Satisfaction</p>
              <p className="text-2xl font-bold text-foreground">
                {analytics.overallSatisfaction.toFixed(2)}
              </p>
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-input bg-card p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-50 p-2.5">
              <Users className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Responses</p>
              <p className="text-2xl font-bold text-foreground">{analytics.totalResponses}</p>
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-input bg-card p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-green-50 p-2.5">
              <TrendingUp className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Response Rate</p>
              <p className="text-2xl font-bold text-foreground">
                {analytics.responseRate.toFixed(2)}%
              </p>
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-input bg-card p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-red-50 p-2.5">
              <AlertTriangle className="h-5 w-5 text-red-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Action Required</p>
              <p className="text-2xl font-bold text-foreground">{analytics.actionRequired}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-input">
        <div className="flex gap-1">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab.key
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground hover:border-muted"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab content */}
      {activeTab === "feedback" && (
        <div className="space-y-4">
          {/* Feedback filters */}
          <div className="flex items-center gap-3 flex-wrap">
            <div className="relative flex-1 min-w-[200px] max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search by comments..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-lg border border-input bg-background pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="rounded-lg border border-input bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="ALL">All Departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <select
              value={ratingFilter}
              onChange={(e) => setRatingFilter(e.target.value)}
              className="rounded-lg border border-input bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="ALL">All Ratings</option>
              {RATING_OPTIONS.filter((r) => r !== "ALL").map((r) => (
                <option key={r} value={r}>
                  {r} Star{r !== "1" ? "s" : ""}
                </option>
              ))}
            </select>
          </div>

          {/* Feedback table */}
          <div className="rounded-lg border border-input bg-card overflow-hidden">
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
              </div>
            ) : feedbacks.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 px-4">
                <div className="rounded-full bg-muted p-4 mb-4">
                  <MessageSquare className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-1">No feedbacks found</h3>
                <p className="text-sm text-muted-foreground">
                  Try adjusting your search or filters
                </p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-input bg-muted/50">
                        <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                          Patient / Contact
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                          Rating
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                          Comments
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                          Department
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                          Date
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-input">
                      {feedbacks.map((fb) => (
                        <tr key={fb.id} className="hover:bg-muted/30 transition-colors">
                          <td className="px-4 py-3">
                            <div className="text-sm font-medium text-foreground">
                              {fb.patient?.name || fb.contact?.name || "Unknown"}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {fb.patient?.phone || fb.contact?.phone || "-"}
                            </div>
                          </td>
                          <td className="px-4 py-3">{renderStars(fb.rating)}</td>
                          <td className="px-4 py-3 text-sm text-foreground max-w-xs truncate">
                            {fb.comments || "-"}
                          </td>
                          <td className="px-4 py-3 text-sm text-foreground">
                            {fb.department || "-"}
                          </td>
                          <td className="px-4 py-3 text-sm text-muted-foreground">
                            {formatDate(fb.createdAt)}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              {fb.actionRequired && (
                                <span className="inline-flex items-center rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700">
                                  Action Needed
                                </span>
                              )}
                              {fb.replyGiven ? (
                                <span className="inline-flex items-center rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">
                                  Replied
                                </span>
                              ) : (
                                <span className="inline-flex items-center rounded-full bg-gray-50 px-2 py-0.5 text-xs font-medium text-gray-600">
                                  Pending
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                <div className="flex items-center justify-between border-t border-input px-4 py-3">
                  <p className="text-sm text-muted-foreground">
                    Showing {(page - 1) * 10 + 1}-{Math.min(page * 10, total)} of {total}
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
        </div>
      )}

      {activeTab === "analytics" && (
        <div className="space-y-6">
          {/* Summary cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-lg border border-input bg-card p-6">
              <h3 className="text-sm font-medium text-muted-foreground mb-2">
                Patient Satisfaction
              </h3>
              <div className="flex items-end gap-2">
                <span className="text-4xl font-bold text-foreground">
                  {analytics.overallSatisfaction.toFixed(2)}
                </span>
                <span className="text-lg text-muted-foreground mb-1">/ 5</span>
              </div>
              <div className="mt-3 h-2 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-yellow-500 transition-all"
                  style={{ width: `${(analytics.overallSatisfaction / 5) * 100}%` }}
                />
              </div>
            </div>
            <div className="rounded-lg border border-input bg-card p-6">
              <h3 className="text-sm font-medium text-muted-foreground mb-2">Response Rate</h3>
              <div className="flex items-end gap-2">
                <span className="text-4xl font-bold text-foreground">
                  {analytics.responseRate.toFixed(2)}
                </span>
                <span className="text-lg text-muted-foreground mb-1">/ 100%</span>
              </div>
              <div className="mt-3 h-2 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-green-500 transition-all"
                  style={{ width: `${analytics.responseRate}%` }}
                />
              </div>
            </div>
          </div>

          {/* Department Performance Bar Chart */}
          <div className="rounded-lg border border-input bg-card p-6">
            <h3 className="text-base font-semibold text-foreground mb-4">
              Department Performance
            </h3>
            {departmentStats.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-10">
                No department data available
              </p>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={departmentStats}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="department" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 5]} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Bar
                    dataKey="avgRating"
                    name="Avg Rating"
                    fill="hsl(var(--primary))"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Performance Trend Line Chart */}
          <div className="rounded-lg border border-input bg-card p-6">
            <h3 className="text-base font-semibold text-foreground mb-4">Performance Trend</h3>
            {performanceTrend.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-10">
                No trend data available
              </p>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={performanceTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 5]} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="avgRating"
                    name="Avg Rating"
                    stroke="hsl(var(--primary))"
                    strokeWidth={2}
                    dot={{ r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="count"
                    name="Responses"
                    stroke="#10b981"
                    strokeWidth={2}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      )}

      {activeTab === "schedule" && (
        <div className="rounded-lg border border-input bg-card overflow-hidden">
          {schedules.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 px-4">
              <div className="rounded-full bg-muted p-4 mb-4">
                <Clock className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-1">
                No schedules configured
              </h3>
              <p className="text-sm text-muted-foreground">
                Feedback collection schedules will appear here
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-input bg-muted/50">
                    <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Name
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Template
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Scheduled Time
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-input">
                  {schedules.map((s) => (
                    <tr key={s.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 text-sm font-medium text-foreground">{s.name}</td>
                      <td className="px-4 py-3 text-sm text-foreground">
                        {s.templateId || "-"}
                      </td>
                      <td className="px-4 py-3 text-sm text-muted-foreground">
                        {s.scheduledAt ? formatDate(s.scheduledAt) : "-"}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${
                            s.isActive
                              ? "bg-green-50 text-green-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {s.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === "share" && (
        <div className="rounded-lg border border-input bg-card p-8">
          <div className="flex flex-col items-center justify-center py-12">
            <div className="rounded-full bg-muted p-4 mb-4">
              <Share2 className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-1">Share Feedback Forms</h3>
            <p className="text-sm text-muted-foreground text-center max-w-md">
              Configure and share feedback collection forms with patients via WhatsApp, email, or
              direct links. This feature is coming soon.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
