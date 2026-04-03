"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CategoryBadge } from "./status-badge";
import type { OutreachTaskWithDetails } from "../types";
import type { OutreachStatus } from "@prisma/client";
import { Phone, Calendar, CheckCircle, Clock, User, FileText } from "lucide-react";
import { toast } from "sonner";

const OUTREACH_STATUS_CONFIG: Record<
  OutreachStatus,
  { label: string; color: string; icon: React.ElementType }
> = {
  PENDING: { label: "Pending", color: "bg-gray-100 text-gray-700", icon: Clock },
  CONTACTED: { label: "Contacted", color: "bg-blue-100 text-blue-700", icon: Phone },
  SCHEDULED: { label: "Scheduled", color: "bg-violet-100 text-violet-700", icon: Calendar },
  COMPLETED: { label: "Completed", color: "bg-emerald-100 text-emerald-700", icon: CheckCircle },
};

type Props = {
  tasks: OutreachTaskWithDetails[];
  loading?: boolean;
  onUpdateStatus?: (id: string, status: OutreachStatus) => Promise<void>;
};

export function OutreachList({ tasks, loading, onUpdateStatus }: Props) {
  const [filter, setFilter] = useState<OutreachStatus | "ALL">("ALL");
  const [updating, setUpdating] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-20 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  const filtered = filter === "ALL" ? tasks : tasks.filter((t) => t.status === filter);

  const handleUpdate = async (id: string, status: OutreachStatus) => {
    if (!onUpdateStatus) return;
    setUpdating(id);
    try {
      await onUpdateStatus(id, status);
      toast.success("Task updated");
    } catch {
      toast.error("Failed to update task");
    } finally {
      setUpdating(null);
    }
  };

  const statuses = Object.keys(OUTREACH_STATUS_CONFIG) as OutreachStatus[];
  const nextStatus: Record<OutreachStatus, OutreachStatus | null> = {
    PENDING: "CONTACTED",
    CONTACTED: "SCHEDULED",
    SCHEDULED: "COMPLETED",
    COMPLETED: null,
  };

  return (
    <div className="space-y-4">
      {/* Filter pills */}
      <div className="flex flex-wrap gap-2">
        <Button
          variant={filter === "ALL" ? "default" : "outline"}
          size="sm"
          onClick={() => setFilter("ALL")}
        >
          All ({tasks.length})
        </Button>
        {statuses.map((s) => {
          const count = tasks.filter((t) => t.status === s).length;
          const Icon = OUTREACH_STATUS_CONFIG[s].icon;
          return (
            <Button
              key={s}
              variant={filter === s ? "default" : "outline"}
              size="sm"
              onClick={() => setFilter(s)}
            >
              <Icon className="h-3.5 w-3.5 mr-1" />
              {OUTREACH_STATUS_CONFIG[s].label} ({count})
            </Button>
          );
        })}
      </div>

      {/* Task list */}
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center">
            <CheckCircle className="mx-auto h-10 w-10 text-muted-foreground/50 mb-3" />
            <p className="text-muted-foreground">No outreach tasks match the current filter.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((task) => {
            const config = OUTREACH_STATUS_CONFIG[task.status];
            const Icon = config.icon;
            const next = nextStatus[task.status];

            return (
              <Card key={task.id} className="hover:shadow-sm transition-shadow">
                <CardContent className="py-3 px-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${config.color}`}>
                          <Icon className="h-3 w-3 mr-1" />
                          {config.label}
                        </span>
                        <CategoryBadge category={task.careRecord.careItem.category} />
                      </div>
                      <p className="text-sm font-medium">
                        {task.patient.name ?? task.patient.email} — {task.careRecord.careItem.name}
                      </p>
                      <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          Assigned: {task.assignedTo.name ?? "—"}
                        </span>
                        <span>Created {new Date(task.createdAt).toLocaleDateString()}</span>
                      </div>
                      {task.notes && (
                        <p className="text-xs text-muted-foreground mt-1">
                          <FileText className="inline h-3 w-3 mr-1" />
                          {task.notes}
                        </p>
                      )}
                    </div>

                    {next && onUpdateStatus && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={updating === task.id}
                        onClick={() => handleUpdate(task.id, next)}
                      >
                        {OUTREACH_STATUS_CONFIG[next].label}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
