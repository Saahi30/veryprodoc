"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import type { RegistryPatient } from "../types";
import type { CareCategory, CareStatus } from "@prisma/client";
import { CATEGORY_CONFIG } from "../utils";
import { Search, Send } from "lucide-react";
import { toast } from "sonner";

type Props = {
  patients: RegistryPatient[];
  loading?: boolean;
  onBulkOutreach?: (careRecordIds: string[], assignedToId: string) => Promise<void>;
  currentUserId?: string;
  onPatientClick?: (patientId: string) => void;
};

export function RegistryTable({
  patients,
  loading,
  onBulkOutreach,
  currentUserId,
  onPatientClick,
}: Props) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<CareStatus | "ALL">("ALL");
  const [categoryFilter, setCategoryFilter] = useState<CareCategory | "ALL">("ALL");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-16 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  const filtered = patients.filter((p) => {
    if (search) {
      const s = search.toLowerCase();
      if (!p.name?.toLowerCase().includes(s) && !p.email.toLowerCase().includes(s)) return false;
    }
    if (statusFilter !== "ALL") {
      const hasStatus = p.careRecords.some((r) => r.status === statusFilter);
      if (!hasStatus) return false;
    }
    if (categoryFilter !== "ALL") {
      const hasCat = p.careRecords.some((r) => r.careItem.category === categoryFilter);
      if (!hasCat) return false;
    }
    return true;
  });

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (selected.size === filtered.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filtered.map((p) => p.id)));
    }
  };

  const handleBulkOutreach = async () => {
    if (!onBulkOutreach || !currentUserId) return;
    // Get all overdue/due care record IDs for selected patients
    const recordIds = filtered
      .filter((p) => selected.has(p.id))
      .flatMap((p) =>
        p.careRecords
          .filter((r) => r.status === "OVERDUE" || r.status === "DUE")
          .map((r) => r.id)
      );

    if (recordIds.length === 0) {
      toast.info("No overdue/due items for selected patients");
      return;
    }

    try {
      await onBulkOutreach(recordIds, currentUserId);
      toast.success(`Created ${recordIds.length} outreach tasks`);
      setSelected(new Set());
    } catch {
      toast.error("Failed to create outreach tasks");
    }
  };

  const statuses: CareStatus[] = ["OVERDUE", "DUE", "UP_TO_DATE", "DECLINED", "NOT_APPLICABLE"];
  const categories = Object.keys(CATEGORY_CONFIG) as CareCategory[];

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search patients..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <div className="flex gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as CareStatus | "ALL")}
            className="text-sm border rounded-lg px-3 py-2 bg-background"
          >
            <option value="ALL">All Statuses</option>
            {statuses.map((s) => (
              <option key={s} value={s}>
                {s.replace("_", " ")}
              </option>
            ))}
          </select>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as CareCategory | "ALL")}
            className="text-sm border rounded-lg px-3 py-2 bg-background"
          >
            <option value="ALL">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_CONFIG[c].label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Bulk actions */}
      {selected.size > 0 && onBulkOutreach && (
        <div className="flex items-center gap-3 p-3 bg-primary/5 rounded-lg border border-primary/20">
          <span className="text-sm font-medium">{selected.size} patient(s) selected</span>
          <Button size="sm" onClick={handleBulkOutreach}>
            <Send className="h-3.5 w-3.5 mr-1" />
            Create Outreach Tasks
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
            Clear
          </Button>
        </div>
      )}

      {/* Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                {onBulkOutreach && (
                  <th className="px-4 py-3 w-10">
                    <input
                      type="checkbox"
                      checked={selected.size === filtered.length && filtered.length > 0}
                      onChange={toggleAll}
                      className="rounded"
                    />
                  </th>
                )}
                <th className="px-4 py-3">Patient</th>
                <th className="px-4 py-3 text-center">Total</th>
                <th className="px-4 py-3 text-center">
                  <span className="text-emerald-600">Up to Date</span>
                </th>
                <th className="px-4 py-3 text-center">
                  <span className="text-amber-600">Due</span>
                </th>
                <th className="px-4 py-3 text-center">
                  <span className="text-red-600">Overdue</span>
                </th>
                <th className="px-4 py-3 text-center">Gaps</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={onBulkOutreach ? 7 : 6}
                    className="px-4 py-8 text-center text-sm text-muted-foreground"
                  >
                    No patients match the current filters.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const gapPercent =
                    p.totalItems > 0
                      ? Math.round(((p.due + p.overdue) / p.totalItems) * 100)
                      : 0;

                  return (
                    <tr
                      key={p.id}
                      className="border-b last:border-0 hover:bg-muted/50 cursor-pointer transition-colors"
                      onClick={() => onPatientClick?.(p.id)}
                    >
                      {onBulkOutreach && (
                        <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={selected.has(p.id)}
                            onChange={() => toggleSelect(p.id)}
                            className="rounded"
                          />
                        </td>
                      )}
                      <td className="px-4 py-3">
                        <p className="text-sm font-medium">{p.name ?? "—"}</p>
                        <p className="text-xs text-muted-foreground">{p.email}</p>
                      </td>
                      <td className="px-4 py-3 text-center text-sm">{p.totalItems}</td>
                      <td className="px-4 py-3 text-center">
                        <Badge variant="secondary" className="bg-emerald-100 text-emerald-700">
                          {p.upToDate}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Badge variant="secondary" className="bg-amber-100 text-amber-700">
                          {p.due}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Badge variant="secondary" className="bg-red-100 text-red-700">
                          {p.overdue}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <div className="w-16 h-2 rounded-full bg-muted overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                gapPercent > 50
                                  ? "bg-red-500"
                                  : gapPercent > 25
                                    ? "bg-amber-500"
                                    : "bg-emerald-500"
                              }`}
                              style={{ width: `${100 - gapPercent}%` }}
                            />
                          </div>
                          <span className="text-xs text-muted-foreground">{100 - gapPercent}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
