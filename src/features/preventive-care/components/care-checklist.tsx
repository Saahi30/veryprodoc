"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge, CategoryBadge } from "./status-badge";
import { CATEGORY_CONFIG } from "../utils";
import type { CareRecordWithDetails } from "../types";
import type { CareCategory, CareStatus } from "@prisma/client";
import {
  CheckCircle,
  XCircle,
  MinusCircle,
  Clock,
  ChevronDown,
  ChevronUp,
  FileText,
} from "lucide-react";
import { toast } from "sonner";

type Props = {
  records: CareRecordWithDetails[];
  isPatientView?: boolean;
  onStatusUpdate?: (id: string, status: CareStatus, extra?: Record<string, unknown>) => Promise<void>;
  loading?: boolean;
};

export function CareChecklist({ records, isPatientView = false, onStatusUpdate, loading }: Props) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [updating, setUpdating] = useState<string | null>(null);
  const [filterCategory, setFilterCategory] = useState<CareCategory | "ALL">("ALL");

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-20 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  if (records.length === 0) {
    return (
      <Card>
        <CardContent className="py-10 text-center">
          <FileText className="mx-auto h-10 w-10 text-muted-foreground/50 mb-3" />
          <p className="text-muted-foreground">No preventive care records found.</p>
        </CardContent>
      </Card>
    );
  }

  const filtered =
    filterCategory === "ALL"
      ? records
      : records.filter((r) => r.careItem.category === filterCategory);

  // Group by category
  const grouped = filtered.reduce(
    (acc, r) => {
      const cat = r.careItem.category;
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(r);
      return acc;
    },
    {} as Record<string, CareRecordWithDetails[]>
  );

  const handleAction = async (id: string, status: CareStatus) => {
    if (!onStatusUpdate) return;
    setUpdating(id);
    try {
      const extra: Record<string, unknown> = {};
      if (status === "UP_TO_DATE") {
        extra.lastCompletedDate = new Date().toISOString();
      }
      await onStatusUpdate(id, status, extra);
      toast.success("Record updated");
    } catch {
      toast.error("Failed to update record");
    } finally {
      setUpdating(null);
    }
  };

  const categories = Object.keys(CATEGORY_CONFIG) as CareCategory[];

  return (
    <div className="space-y-4">
      {/* Filter pills */}
      <div className="flex flex-wrap gap-2">
        <Button
          variant={filterCategory === "ALL" ? "default" : "outline"}
          size="sm"
          onClick={() => setFilterCategory("ALL")}
        >
          All ({records.length})
        </Button>
        {categories.map((cat) => {
          const count = records.filter((r) => r.careItem.category === cat).length;
          if (count === 0) return null;
          return (
            <Button
              key={cat}
              variant={filterCategory === cat ? "default" : "outline"}
              size="sm"
              onClick={() => setFilterCategory(cat)}
            >
              {CATEGORY_CONFIG[cat].label} ({count})
            </Button>
          );
        })}
      </div>

      {/* Grouped records */}
      {Object.entries(grouped).map(([category, items]) => (
        <div key={category} className="space-y-2">
          <div className="flex items-center gap-2 px-1">
            <CategoryBadge category={category as CareCategory} />
            <span className="text-xs text-muted-foreground">{items.length} items</span>
          </div>
          <div className="space-y-2">
            {items.map((record) => {
              const isExpanded = expandedId === record.id;
              const isUpdating = updating === record.id;

              return (
                <Card
                  key={record.id}
                  className={`transition-all duration-150 ${
                    record.status === "OVERDUE" ? "border-red-200 bg-red-50/30" : ""
                  }`}
                >
                  <div
                    className="flex items-center justify-between px-4 py-3 cursor-pointer"
                    onClick={() => setExpandedId(isExpanded ? null : record.id)}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <StatusBadge status={record.status} />
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{record.careItem.name}</p>
                        <p className="text-xs text-muted-foreground truncate">
                          {record.careItem.description}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {record.nextDueDate && (
                        <span className="text-xs text-muted-foreground hidden sm:inline">
                          {record.status === "UP_TO_DATE" ? "Next: " : "Due: "}
                          {new Date(record.nextDueDate).toLocaleDateString()}
                        </span>
                      )}
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                  </div>

                  {isExpanded && (
                    <CardContent className="pt-0 pb-4 border-t">
                      <div className="grid grid-cols-2 gap-3 mt-3 text-xs">
                        <div>
                          <span className="text-muted-foreground">Frequency:</span>{" "}
                          {record.careItem.frequencyMonths === 0
                            ? "One-time"
                            : record.careItem.frequencyMonths >= 12
                              ? `Every ${record.careItem.frequencyMonths / 12} year(s)`
                              : `Every ${record.careItem.frequencyMonths} month(s)`}
                        </div>
                        <div>
                          <span className="text-muted-foreground">Last Completed:</span>{" "}
                          {record.lastCompletedDate
                            ? new Date(record.lastCompletedDate).toLocaleDateString()
                            : "Never"}
                        </div>
                        {record.orderingProvider && (
                          <div>
                            <span className="text-muted-foreground">Provider:</span>{" "}
                            {record.orderingProvider.name ?? "Unknown"}
                          </div>
                        )}
                        {record.notes && (
                          <div className="col-span-2">
                            <span className="text-muted-foreground">Notes:</span> {record.notes}
                          </div>
                        )}
                        {record.declineReason && (
                          <div className="col-span-2">
                            <span className="text-muted-foreground">Decline Reason:</span>{" "}
                            {record.declineReason}
                          </div>
                        )}
                      </div>

                      {/* Actions */}
                      {onStatusUpdate && record.status !== "NOT_APPLICABLE" && (
                        <div className="flex flex-wrap gap-2 mt-4">
                          {record.status !== "UP_TO_DATE" && (
                            <Button
                              size="sm"
                              variant="default"
                              disabled={isUpdating}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAction(record.id, "UP_TO_DATE");
                              }}
                            >
                              <CheckCircle className="h-3.5 w-3.5 mr-1" />
                              Mark Completed
                            </Button>
                          )}
                          {!isPatientView && record.status !== "DECLINED" && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isUpdating}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAction(record.id, "DECLINED");
                              }}
                            >
                              <XCircle className="h-3.5 w-3.5 mr-1" />
                              Declined
                            </Button>
                          )}
                          {!isPatientView && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isUpdating}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAction(record.id, "NOT_APPLICABLE");
                              }}
                            >
                              <MinusCircle className="h-3.5 w-3.5 mr-1" />
                              N/A
                            </Button>
                          )}
                          {record.status === "UP_TO_DATE" && (
                            <Badge variant="secondary" className="text-xs">
                              <Clock className="h-3 w-3 mr-1" />
                              {record.nextDueDate
                                ? `Next due ${new Date(record.nextDueDate).toLocaleDateString()}`
                                : "Complete"}
                            </Badge>
                          )}
                        </div>
                      )}
                    </CardContent>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
