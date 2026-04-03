"use client";

import { useCallback, useEffect, useState } from "react";
import { format } from "date-fns";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from "recharts";
import {
  Plus,
  Download,
  Filter,
  BarChart3,
  MoreHorizontal,
  Pencil,
  Trash2,
  Search,
  X,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { KpiCard } from "@/components/ui/kpi-card";
import { toast } from "sonner";

// ─── Types ───────────────────────────────────────────────────────────────────

type Task = {
  id: string;
  title: string;
  description: string | null;
  type: string;
  leadName: string | null;
  leadContact: string | null;
  priority: string;
  assignedToId: string | null;
  startDate: string | null;
  endDate: string | null;
  status: string;
  outcome: string | null;
  source: string;
  callQuality: string | null;
  dispositions: string[];
  conversationId: string | null;
  createdById: string | null;
  statusHistory: unknown;
  createdAt: string;
  updatedAt: string;
  assignedTo: { id: string; name: string | null } | null;
  createdBy: { id: string; name: string | null } | null;
};

type Analytics = {
  totalTasksToday: number;
  byType: { type: string; count: number }[];
  byStatus: { status: string; count: number }[];
  byPriority: { priority: string; count: number }[];
};

// ─── Constants ───────────────────────────────────────────────────────────────

const PRIORITY_COLORS: Record<string, string> = {
  HIGHEST: "#EF4444",
  HIGH: "#F59E0B",
  MEDIUM: "#3B82F6",
  LOW: "#10B981",
  LOWEST: "#6B7280",
};

const STATUS_COLORS: Record<string, string> = {
  PENDING: "#6B7280",
  IN_PROGRESS: "#3B82F6",
  COMPLETED: "#10B981",
  CANCELLED: "#EF4444",
};

const PRIORITY_BADGE_CLASSES: Record<string, string> = {
  HIGHEST: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  HIGH: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
  MEDIUM: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  LOW: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  LOWEST: "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400",
};

const STATUS_BADGE_CLASSES: Record<string, string> = {
  PENDING: "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400",
  IN_PROGRESS: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  COMPLETED: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  CANCELLED: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
};

const SOURCE_BADGE_CLASSES: Record<string, string> = {
  AI_GENERATED: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  MANUAL: "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400",
  SYSTEM: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
};

const TASK_TYPES = ["FOLLOW_UP", "CALL_BACK", "APPOINTMENT", "REFERRAL", "OTHER"];
const TASK_STATUSES = ["PENDING", "IN_PROGRESS", "COMPLETED", "CANCELLED"];
const TASK_PRIORITIES = ["LOWEST", "LOW", "MEDIUM", "HIGH", "HIGHEST"];
const TASK_SOURCES = ["MANUAL", "AI_GENERATED", "SYSTEM"];

function formatLabel(val: string) {
  return val
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

// ─── Component ───────────────────────────────────────────────────────────────

export function TasksClient() {
  const [activeTab, setActiveTab] = useState<"tasks" | "ai" | "analytics">("tasks");

  // Tasks state
  const [tasks, setTasks] = useState<Task[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [filterStatus, setFilterStatus] = useState("");
  const [filterPriority, setFilterPriority] = useState("");
  const [filterType, setFilterType] = useState("");
  const [filterSource, setFilterSource] = useState("");
  const [filterStartDate, setFilterStartDate] = useState("");
  const [filterEndDate, setFilterEndDate] = useState("");

  // AI Tasks state
  const [aiTasks, setAiTasks] = useState<Task[]>([]);
  const [aiTotal, setAiTotal] = useState(0);
  const [aiPage, setAiPage] = useState(1);
  const [aiTotalPages, setAiTotalPages] = useState(1);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiFilterPriority, setAiFilterPriority] = useState("");
  const [aiFilterType, setAiFilterType] = useState("");
  const [aiFilterStatus, setAiFilterStatus] = useState("");
  const [aiFilterStartDate, setAiFilterStartDate] = useState("");
  const [aiFilterEndDate, setAiFilterEndDate] = useState("");

  // Analytics state
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsStartDate, setAnalyticsStartDate] = useState("");
  const [analyticsEndDate, setAnalyticsEndDate] = useState("");

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    type: "FOLLOW_UP",
    leadName: "",
    leadContact: "",
    priority: "MEDIUM",
    assignedToId: "",
    startDate: "",
    endDate: "",
    source: "MANUAL",
    status: "PENDING",
    outcome: "",
  });
  const [submitting, setSubmitting] = useState(false);

  // Delete confirmation
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // ─── Fetch tasks ───────────────────────────────────────────────────────────

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("page", String(page));
      params.set("pageSize", "10");
      if (search) params.set("search", search);
      if (filterStatus) params.set("status", filterStatus);
      if (filterPriority) params.set("priority", filterPriority);
      if (filterType) params.set("type", filterType);
      if (filterSource) params.set("source", filterSource);
      if (filterStartDate) params.set("startDate", filterStartDate);
      if (filterEndDate) params.set("endDate", filterEndDate);

      const res = await fetch(`/api/crm/tasks?${params.toString()}`);
      const json = await res.json();
      if (json.success) {
        setTasks(json.data.tasks);
        setTotal(json.data.total);
        setTotalPages(json.data.totalPages);
      }
    } catch {
      toast.error("Failed to fetch tasks");
    } finally {
      setLoading(false);
    }
  }, [page, search, filterStatus, filterPriority, filterType, filterSource, filterStartDate, filterEndDate]);

  const fetchAiTasks = useCallback(async () => {
    setAiLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("page", String(aiPage));
      params.set("pageSize", "10");
      params.set("source", "AI_GENERATED");
      if (aiFilterPriority) params.set("priority", aiFilterPriority);
      if (aiFilterType) params.set("type", aiFilterType);
      if (aiFilterStatus) params.set("status", aiFilterStatus);
      if (aiFilterStartDate) params.set("startDate", aiFilterStartDate);
      if (aiFilterEndDate) params.set("endDate", aiFilterEndDate);

      const res = await fetch(`/api/crm/tasks?${params.toString()}`);
      const json = await res.json();
      if (json.success) {
        setAiTasks(json.data.tasks);
        setAiTotal(json.data.total);
        setAiTotalPages(json.data.totalPages);
      }
    } catch {
      toast.error("Failed to fetch AI tasks");
    } finally {
      setAiLoading(false);
    }
  }, [aiPage, aiFilterPriority, aiFilterType, aiFilterStatus, aiFilterStartDate, aiFilterEndDate]);

  const fetchAnalytics = useCallback(async () => {
    setAnalyticsLoading(true);
    try {
      const params = new URLSearchParams();
      if (analyticsStartDate) params.set("startDate", analyticsStartDate);
      if (analyticsEndDate) params.set("endDate", analyticsEndDate);

      const res = await fetch(`/api/crm/tasks/analytics?${params.toString()}`);
      const json = await res.json();
      if (json.success) {
        setAnalytics(json.data);
      }
    } catch {
      toast.error("Failed to fetch analytics");
    } finally {
      setAnalyticsLoading(false);
    }
  }, [analyticsStartDate, analyticsEndDate]);

  useEffect(() => {
    if (activeTab === "tasks") fetchTasks();
  }, [activeTab, fetchTasks]);

  useEffect(() => {
    if (activeTab === "ai") fetchAiTasks();
  }, [activeTab, fetchAiTasks]);

  useEffect(() => {
    if (activeTab === "analytics") fetchAnalytics();
  }, [activeTab, fetchAnalytics]);

  // ─── Create / Update ──────────────────────────────────────────────────────

  function openCreateDialog() {
    setEditingTask(null);
    setFormData({
      title: "",
      description: "",
      type: "FOLLOW_UP",
      leadName: "",
      leadContact: "",
      priority: "MEDIUM",
      assignedToId: "",
      startDate: "",
      endDate: "",
      source: "MANUAL",
      status: "PENDING",
      outcome: "",
    });
    setDialogOpen(true);
  }

  function openEditDialog(task: Task) {
    setEditingTask(task);
    setFormData({
      title: task.title,
      description: task.description || "",
      type: task.type,
      leadName: task.leadName || "",
      leadContact: task.leadContact || "",
      priority: task.priority,
      assignedToId: task.assignedToId || "",
      startDate: task.startDate ? task.startDate.slice(0, 10) : "",
      endDate: task.endDate ? task.endDate.slice(0, 10) : "",
      source: task.source,
      status: task.status,
      outcome: task.outcome || "",
    });
    setDialogOpen(true);
  }

  async function handleSubmit() {
    if (!formData.title.trim()) {
      toast.error("Title is required");
      return;
    }
    setSubmitting(true);
    try {
      if (editingTask) {
        const res = await fetch(`/api/crm/tasks/${editingTask.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: formData.title,
            description: formData.description || undefined,
            type: formData.type,
            leadName: formData.leadName || undefined,
            leadContact: formData.leadContact || undefined,
            priority: formData.priority,
            assignedToId: formData.assignedToId || undefined,
            startDate: formData.startDate || undefined,
            endDate: formData.endDate || undefined,
            source: formData.source,
            status: formData.status,
            outcome: formData.outcome || undefined,
          }),
        });
        const json = await res.json();
        if (json.success) {
          toast.success("Task updated");
          setDialogOpen(false);
          fetchTasks();
          if (activeTab === "ai") fetchAiTasks();
        } else {
          toast.error(json.error || "Update failed");
        }
      } else {
        const res = await fetch("/api/crm/tasks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: formData.title,
            description: formData.description || undefined,
            type: formData.type,
            leadName: formData.leadName || undefined,
            leadContact: formData.leadContact || undefined,
            priority: formData.priority,
            assignedToId: formData.assignedToId || undefined,
            startDate: formData.startDate || undefined,
            endDate: formData.endDate || undefined,
            source: formData.source,
          }),
        });
        const json = await res.json();
        if (json.success) {
          toast.success("Task created");
          setDialogOpen(false);
          setPage(1);
          fetchTasks();
        } else {
          toast.error(json.error || "Creation failed");
        }
      }
    } catch {
      toast.error("Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  // ─── Delete ────────────────────────────────────────────────────────────────

  async function handleDelete() {
    if (!deleteId) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/crm/tasks/${deleteId}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (json.success) {
        toast.success("Task deleted");
        setDeleteId(null);
        fetchTasks();
        if (activeTab === "ai") fetchAiTasks();
      } else {
        toast.error(json.error || "Delete failed");
      }
    } catch {
      toast.error("Something went wrong");
    } finally {
      setDeleting(false);
    }
  }

  // ─── Export ────────────────────────────────────────────────────────────────

  function handleExport() {
    const headers = [
      "Title",
      "Description",
      "Type",
      "Lead Name",
      "Lead Contact",
      "Priority",
      "Assigned To",
      "Start Date",
      "Status",
      "Outcome",
      "Source",
      "Created By",
    ];
    const rows = tasks.map((t) => [
      t.title,
      t.description || "",
      t.type,
      t.leadName || "",
      t.leadContact || "",
      t.priority,
      t.assignedTo?.name || "",
      t.startDate ? format(new Date(t.startDate), "yyyy-MM-dd") : "",
      t.status,
      t.outcome || "",
      t.source,
      t.createdBy?.name || "",
    ]);
    const csv = [headers, ...rows].map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tasks-export-${format(new Date(), "yyyy-MM-dd")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // ─── Task table renderer ──────────────────────────────────────────────────

  function renderTaskTable(
    taskList: Task[],
    isLoading: boolean,
    currentPage: number,
    pageTotalPages: number,
    onPageChange: (p: number) => void
  ) {
    if (isLoading) {
      return (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      );
    }

    if (taskList.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
          <p className="text-sm">No tasks found</p>
        </div>
      );
    }

    return (
      <>
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Lead Name</TableHead>
                <TableHead>Lead Contact</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Assigned To</TableHead>
                <TableHead>Start Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Outcome</TableHead>
                <TableHead>Task Source</TableHead>
                <TableHead>Created By</TableHead>
                <TableHead className="w-10"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {taskList.map((task) => (
                <TableRow key={task.id}>
                  <TableCell className="font-medium max-w-[160px] truncate">
                    {task.title}
                  </TableCell>
                  <TableCell className="max-w-[140px] truncate text-muted-foreground">
                    {task.description || "-"}
                  </TableCell>
                  <TableCell>{formatLabel(task.type)}</TableCell>
                  <TableCell>{task.leadName || "-"}</TableCell>
                  <TableCell>{task.leadContact || "-"}</TableCell>
                  <TableCell>
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${PRIORITY_BADGE_CLASSES[task.priority] || ""}`}
                    >
                      {formatLabel(task.priority)}
                    </span>
                  </TableCell>
                  <TableCell>{task.assignedTo?.name || "-"}</TableCell>
                  <TableCell>
                    {task.startDate
                      ? format(new Date(task.startDate), "MMM d, yyyy")
                      : "-"}
                  </TableCell>
                  <TableCell>
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_BADGE_CLASSES[task.status] || ""}`}
                    >
                      {formatLabel(task.status)}
                    </span>
                  </TableCell>
                  <TableCell className="max-w-[120px] truncate">
                    {task.outcome || "-"}
                  </TableCell>
                  <TableCell>
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${SOURCE_BADGE_CLASSES[task.source] || ""}`}
                    >
                      {formatLabel(task.source)}
                    </span>
                  </TableCell>
                  <TableCell>{task.createdBy?.name || "-"}</TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button variant="ghost" size="icon-sm">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        }
                      />
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() => openEditDialog(task)}
                        >
                          <Pencil className="h-4 w-4" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          variant="destructive"
                          onClick={() => setDeleteId(task.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {pageTotalPages > 1 && (
          <div className="flex items-center justify-between pt-4">
            <p className="text-sm text-muted-foreground">
              Page {currentPage} of {pageTotalPages}
            </p>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage <= 1}
                onClick={() => onPageChange(currentPage - 1)}
              >
                Previous
              </Button>
              {Array.from({ length: pageTotalPages }, (_, i) => i + 1)
                .filter(
                  (p) =>
                    p === 1 ||
                    p === pageTotalPages ||
                    Math.abs(p - currentPage) <= 2
                )
                .reduce<(number | string)[]>((acc, p, idx, arr) => {
                  if (idx > 0 && p - (arr[idx - 1] as number) > 1) {
                    acc.push("...");
                  }
                  acc.push(p);
                  return acc;
                }, [])
                .map((item, idx) =>
                  typeof item === "string" ? (
                    <span key={`ellipsis-${idx}`} className="px-2 text-muted-foreground">
                      ...
                    </span>
                  ) : (
                    <Button
                      key={item}
                      variant={item === currentPage ? "default" : "outline"}
                      size="sm"
                      onClick={() => onPageChange(item)}
                    >
                      {item}
                    </Button>
                  )
                )}
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage >= pageTotalPages}
                onClick={() => onPageChange(currentPage + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </>
    );
  }

  // ─── Render ────────────────────────────────────────────────────────────────

  const tabs = [
    { key: "tasks" as const, label: "Tasks" },
    { key: "ai" as const, label: "AI Tasks" },
    { key: "analytics" as const, label: "Analytics" },
  ];

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Tasks</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Manage and track all tasks across your CRM.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeTab === tab.key
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ─── Tasks Tab ──────────────────────────────────────────────────────── */}
      {activeTab === "tasks" && (
        <div className="space-y-4">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="text-xs">
              {total} total
            </Badge>
            <Button size="sm" onClick={openCreateDialog}>
              <Plus className="h-4 w-4" />
              Add Task
            </Button>
            <Button size="sm" variant="outline" onClick={handleExport}>
              <Download className="h-4 w-4" />
              Export Tasks
            </Button>
            <Button
              size="sm"
              variant={showFilters ? "secondary" : "outline"}
              onClick={() => setShowFilters(!showFilters)}
            >
              <Filter className="h-4 w-4" />
              Filters
            </Button>
            <Button
              size="sm"
              variant={showStats ? "secondary" : "outline"}
              onClick={() => setShowStats(!showStats)}
            >
              <BarChart3 className="h-4 w-4" />
              Stats
            </Button>
          </div>

          {/* Search */}
          <div className="relative max-w-sm">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name or phone..."
              className="pl-8"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
            {search && (
              <button
                onClick={() => {
                  setSearch("");
                  setPage(1);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2"
              >
                <X className="h-4 w-4 text-muted-foreground" />
              </button>
            )}
          </div>

          {/* Filters panel */}
          {showFilters && (
            <div className="flex flex-wrap items-end gap-3 rounded-lg border p-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">
                  Status
                </label>
                <Select
                  value={filterStatus}
                  onValueChange={(val) => {
                    setFilterStatus(val ?? "");
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="w-[140px]">
                    <SelectValue placeholder="All statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All</SelectItem>
                    {TASK_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {formatLabel(s)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">
                  Priority
                </label>
                <Select
                  value={filterPriority}
                  onValueChange={(val) => {
                    setFilterPriority(val ?? "");
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="w-[140px]">
                    <SelectValue placeholder="All priorities" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All</SelectItem>
                    {TASK_PRIORITIES.map((p) => (
                      <SelectItem key={p} value={p}>
                        {formatLabel(p)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">
                  Type
                </label>
                <Select
                  value={filterType}
                  onValueChange={(val) => {
                    setFilterType(val ?? "");
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="w-[140px]">
                    <SelectValue placeholder="All types" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All</SelectItem>
                    {TASK_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {formatLabel(t)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">
                  Source
                </label>
                <Select
                  value={filterSource}
                  onValueChange={(val) => {
                    setFilterSource(val ?? "");
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="w-[140px]">
                    <SelectValue placeholder="All sources" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All</SelectItem>
                    {TASK_SOURCES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {formatLabel(s)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">
                  Start Date
                </label>
                <Input
                  type="date"
                  value={filterStartDate}
                  onChange={(e) => {
                    setFilterStartDate(e.target.value);
                    setPage(1);
                  }}
                  className="w-[150px]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">
                  End Date
                </label>
                <Input
                  type="date"
                  value={filterEndDate}
                  onChange={(e) => {
                    setFilterEndDate(e.target.value);
                    setPage(1);
                  }}
                  className="w-[150px]"
                />
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setFilterStatus("");
                  setFilterPriority("");
                  setFilterType("");
                  setFilterSource("");
                  setFilterStartDate("");
                  setFilterEndDate("");
                  setPage(1);
                }}
              >
                Clear
              </Button>
            </div>
          )}

          {/* Quick stats */}
          {showStats && (
            <div className="grid gap-4 sm:grid-cols-4">
              <KpiCard
                title="Total Tasks"
                value={total}
                icon={BarChart3}
                iconColor="text-blue-500"
                iconBg="bg-blue-500/10"
              />
              <KpiCard
                title="Pending"
                value={tasks.filter((t) => t.status === "PENDING").length}
                iconColor="text-gray-500"
                iconBg="bg-gray-500/10"
              />
              <KpiCard
                title="In Progress"
                value={tasks.filter((t) => t.status === "IN_PROGRESS").length}
                iconColor="text-blue-500"
                iconBg="bg-blue-500/10"
              />
              <KpiCard
                title="Completed"
                value={tasks.filter((t) => t.status === "COMPLETED").length}
                iconColor="text-green-500"
                iconBg="bg-green-500/10"
              />
            </div>
          )}

          {renderTaskTable(tasks, loading, page, totalPages, setPage)}
        </div>
      )}

      {/* ─── AI Tasks Tab ───────────────────────────────────────────────────── */}
      {activeTab === "ai" && (
        <div className="space-y-4">
          {/* Filter row */}
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">
                Priority
              </label>
              <Select
                value={aiFilterPriority}
                onValueChange={(val) => {
                  setAiFilterPriority(val ?? "");
                  setAiPage(1);
                }}
              >
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Select Priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All</SelectItem>
                  {TASK_PRIORITIES.map((p) => (
                    <SelectItem key={p} value={p}>
                      {formatLabel(p)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">
                Type
              </label>
              <Select
                value={aiFilterType}
                onValueChange={(val) => {
                  setAiFilterType(val ?? "");
                  setAiPage(1);
                }}
              >
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Select Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All</SelectItem>
                  {TASK_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {formatLabel(t)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">
                Status
              </label>
              <Select
                value={aiFilterStatus}
                onValueChange={(val) => {
                  setAiFilterStatus(val ?? "");
                  setAiPage(1);
                }}
              >
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Select Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All</SelectItem>
                  {TASK_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {formatLabel(s)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">
                Start Date
              </label>
              <Input
                type="date"
                value={aiFilterStartDate}
                onChange={(e) => {
                  setAiFilterStartDate(e.target.value);
                  setAiPage(1);
                }}
                className="w-[150px]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">
                End Date
              </label>
              <Input
                type="date"
                value={aiFilterEndDate}
                onChange={(e) => {
                  setAiFilterEndDate(e.target.value);
                  setAiPage(1);
                }}
                className="w-[150px]"
              />
            </div>
          </div>

          <Badge variant="secondary" className="text-xs">
            {aiTotal} AI-generated tasks
          </Badge>

          {renderTaskTable(aiTasks, aiLoading, aiPage, aiTotalPages, setAiPage)}
        </div>
      )}

      {/* ─── Analytics Tab ──────────────────────────────────────────────────── */}
      {activeTab === "analytics" && (
        <div className="space-y-6">
          {/* Date range filter */}
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">
                Start Date
              </label>
              <Input
                type="date"
                value={analyticsStartDate}
                onChange={(e) => setAnalyticsStartDate(e.target.value)}
                className="w-[150px]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">
                End Date
              </label>
              <Input
                type="date"
                value={analyticsEndDate}
                onChange={(e) => setAnalyticsEndDate(e.target.value)}
                className="w-[150px]"
              />
            </div>
            {(analyticsStartDate || analyticsEndDate) && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setAnalyticsStartDate("");
                  setAnalyticsEndDate("");
                }}
              >
                Clear
              </Button>
            )}
          </div>

          {analyticsLoading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : analytics ? (
            <>
              {/* KPI */}
              <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
                <KpiCard
                  title="Total Tasks Today"
                  value={analytics.totalTasksToday}
                  icon={BarChart3}
                  iconColor="text-blue-500"
                  iconBg="bg-blue-500/10"
                />
              </div>

              {/* Charts */}
              <div className="grid gap-6 md:grid-cols-3">
                {/* By Type */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">By Type</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {analytics.byType.length > 0 ? (
                      <ResponsiveContainer width="100%" height={260}>
                        <PieChart>
                          <Pie
                            data={analytics.byType.map((d) => ({
                              name: formatLabel(d.type),
                              value: d.count,
                            }))}
                            cx="50%"
                            cy="50%"
                            innerRadius={50}
                            outerRadius={80}
                            paddingAngle={3}
                            dataKey="value"
                          >
                            {analytics.byType.map((d, idx) => (
                              <Cell
                                key={d.type}
                                fill={
                                  [
                                    "#3B82F6",
                                    "#F59E0B",
                                    "#10B981",
                                    "#EF4444",
                                    "#8B5CF6",
                                  ][idx % 5]
                                }
                              />
                            ))}
                          </Pie>
                          <Tooltip />
                          <Legend />
                        </PieChart>
                      </ResponsiveContainer>
                    ) : (
                      <p className="text-center text-sm text-muted-foreground py-10">
                        No data
                      </p>
                    )}
                  </CardContent>
                </Card>

                {/* By Status */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">By Status</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {analytics.byStatus.length > 0 ? (
                      <ResponsiveContainer width="100%" height={260}>
                        <PieChart>
                          <Pie
                            data={analytics.byStatus.map((d) => ({
                              name: formatLabel(d.status),
                              value: d.count,
                            }))}
                            cx="50%"
                            cy="50%"
                            innerRadius={50}
                            outerRadius={80}
                            paddingAngle={3}
                            dataKey="value"
                          >
                            {analytics.byStatus.map((d) => (
                              <Cell
                                key={d.status}
                                fill={STATUS_COLORS[d.status] || "#6B7280"}
                              />
                            ))}
                          </Pie>
                          <Tooltip />
                          <Legend />
                        </PieChart>
                      </ResponsiveContainer>
                    ) : (
                      <p className="text-center text-sm text-muted-foreground py-10">
                        No data
                      </p>
                    )}
                  </CardContent>
                </Card>

                {/* By Priority */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">By Priority</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {analytics.byPriority.length > 0 ? (
                      <ResponsiveContainer width="100%" height={260}>
                        <PieChart>
                          <Pie
                            data={analytics.byPriority.map((d) => ({
                              name: formatLabel(d.priority),
                              value: d.count,
                            }))}
                            cx="50%"
                            cy="50%"
                            innerRadius={50}
                            outerRadius={80}
                            paddingAngle={3}
                            dataKey="value"
                          >
                            {analytics.byPriority.map((d) => (
                              <Cell
                                key={d.priority}
                                fill={PRIORITY_COLORS[d.priority] || "#6B7280"}
                              />
                            ))}
                          </Pie>
                          <Tooltip />
                          <Legend />
                        </PieChart>
                      </ResponsiveContainer>
                    ) : (
                      <p className="text-center text-sm text-muted-foreground py-10">
                        No data
                      </p>
                    )}
                  </CardContent>
                </Card>
              </div>
            </>
          ) : null}
        </div>
      )}

      {/* ─── Create/Edit Dialog ─────────────────────────────────────────────── */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingTask ? "Edit Task" : "Create Task"}
            </DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2 max-h-[60vh] overflow-y-auto">
            <div className="space-y-1">
              <label className="text-xs font-medium">Title *</label>
              <Input
                value={formData.title}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                placeholder="Task title"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">Description</label>
              <Input
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder="Optional description"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium">Type</label>
                <Select
                  value={formData.type}
                  onValueChange={(val) =>
                    setFormData({ ...formData, type: val ?? "FOLLOW_UP" })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TASK_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {formatLabel(t)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Priority</label>
                <Select
                  value={formData.priority}
                  onValueChange={(val) =>
                    setFormData({ ...formData, priority: val ?? "MEDIUM" })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TASK_PRIORITIES.map((p) => (
                      <SelectItem key={p} value={p}>
                        {formatLabel(p)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium">Lead Name</label>
                <Input
                  value={formData.leadName}
                  onChange={(e) =>
                    setFormData({ ...formData, leadName: e.target.value })
                  }
                  placeholder="Lead name"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Lead Contact</label>
                <Input
                  value={formData.leadContact}
                  onChange={(e) =>
                    setFormData({ ...formData, leadContact: e.target.value })
                  }
                  placeholder="Phone or email"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium">Start Date</label>
                <Input
                  type="date"
                  value={formData.startDate}
                  onChange={(e) =>
                    setFormData({ ...formData, startDate: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">End Date</label>
                <Input
                  type="date"
                  value={formData.endDate}
                  onChange={(e) =>
                    setFormData({ ...formData, endDate: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">Source</label>
              <Select
                value={formData.source}
                onValueChange={(val) =>
                  setFormData({ ...formData, source: val ?? "MANUAL" })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TASK_SOURCES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {formatLabel(s)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {editingTask && (
              <>
                <div className="space-y-1">
                  <label className="text-xs font-medium">Status</label>
                  <Select
                    value={formData.status}
                    onValueChange={(val) =>
                      setFormData({ ...formData, status: val ?? "PENDING" })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TASK_STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {formatLabel(s)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium">Outcome</label>
                  <Input
                    value={formData.outcome}
                    onChange={(e) =>
                      setFormData({ ...formData, outcome: e.target.value })
                    }
                    placeholder="Task outcome"
                  />
                </div>
              </>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDialogOpen(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={submitting}>
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {editingTask ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── Delete Confirmation Dialog ─────────────────────────────────────── */}
      <Dialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Task</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Are you sure you want to delete this task? This action cannot be undone.
          </p>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteId(null)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
