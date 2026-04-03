"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CATEGORY_CONFIG } from "../utils";
import type { ReportMetrics } from "../types";
import {
  Users,
  CheckCircle,
  AlertTriangle,
  Send,
  TrendingUp,
} from "lucide-react";

type Props = {
  metrics: ReportMetrics | null;
  loading?: boolean;
};

export function ReportingDashboard({ metrics, loading }: Props) {
  if (loading || !metrics) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 rounded-lg" />
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-64 rounded-lg" />
          <Skeleton className="h-64 rounded-lg" />
        </div>
      </div>
    );
  }

  const summaryCards = [
    {
      title: "Total Patients",
      value: metrics.totalPatients,
      icon: Users,
      color: "text-blue-500",
      bg: "bg-blue-500/10",
    },
    {
      title: "Up-to-Date Rate",
      value: `${metrics.upToDatePercent}%`,
      icon: CheckCircle,
      color: "text-emerald-500",
      bg: "bg-emerald-500/10",
    },
    {
      title: "Overdue Items",
      value: metrics.overdueCount,
      icon: AlertTriangle,
      color: "text-red-500",
      bg: "bg-red-500/10",
    },
    {
      title: "Outreach Completion",
      value: `${metrics.outreachCompletionRate}%`,
      icon: Send,
      color: "text-violet-500",
      bg: "bg-violet-500/10",
    },
  ];

  const maxMonthly = Math.max(...metrics.monthlyCompletions.map((m) => m.count), 1);

  return (
    <div className="space-y-6">
      {/* Summary metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {summaryCards.map((card) => (
          <Card key={card.title} className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {card.title}
              </CardTitle>
              <div className={`p-2 rounded-lg ${card.bg}`}>
                <card.icon className={`h-4 w-4 ${card.color}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tracking-tight">{card.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Care gap distribution by category */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Care Gap Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {metrics.byCategory
                .filter((c) => c.total > 0)
                .map((cat) => {
                  const config = CATEGORY_CONFIG[cat.category];
                  const upToDatePct = cat.total > 0 ? Math.round((cat.upToDate / cat.total) * 100) : 0;
                  const overduePct = cat.total > 0 ? Math.round((cat.overdue / cat.total) * 100) : 0;

                  return (
                    <div key={cat.category}>
                      <div className="flex items-center justify-between mb-1">
                        <span className={`text-xs font-medium ${config.color}`}>{config.label}</span>
                        <span className="text-xs text-muted-foreground">
                          {cat.upToDate}/{cat.total} up to date
                        </span>
                      </div>
                      <div className="h-3 rounded-full bg-muted overflow-hidden flex">
                        <div
                          className="h-full bg-emerald-500 transition-all"
                          style={{ width: `${upToDatePct}%` }}
                        />
                        <div
                          className="h-full bg-red-400 transition-all"
                          style={{ width: `${overduePct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              {metrics.byCategory.every((c) => c.total === 0) && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No care records to display.
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Monthly completions trend */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Monthly Completions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-end justify-between gap-2 h-40">
              {metrics.monthlyCompletions.map((m) => {
                const heightPct = maxMonthly > 0 ? (m.count / maxMonthly) * 100 : 0;
                const monthLabel = new Date(m.month + "-01").toLocaleDateString("en-US", {
                  month: "short",
                });

                return (
                  <div key={m.month} className="flex flex-col items-center flex-1 gap-1">
                    <span className="text-xs font-medium text-muted-foreground">{m.count}</span>
                    <div className="w-full flex justify-center">
                      <div
                        className="w-8 rounded-t bg-primary/80 transition-all min-h-[4px]"
                        style={{ height: `${Math.max(heightPct, 3)}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-muted-foreground">{monthLabel}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
