"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CareChecklist } from "@/features/preventive-care/components";
import { useCareRecords, useActivityLog } from "@/features/preventive-care/hooks";
import { ActivityLogList } from "@/features/preventive-care/components";
import {
  ClipboardList,
  Users,
  Send,
  BarChart3,
  AlertTriangle,
  CheckCircle,
  Clock,
} from "lucide-react";

type Props = {
  userId: string;
  role: string;
};

export function PreventiveCareOverview({ userId, role }: Props) {
  const isPatient = role === "PATIENT";
  const { records, loading, updateStatus } = useCareRecords(isPatient ? userId : undefined);
  const { logs, loading: logsLoading } = useActivityLog(isPatient ? userId : undefined);

  const overdue = records.filter((r) => r.status === "OVERDUE").length;
  const due = records.filter((r) => r.status === "DUE").length;
  const upToDate = records.filter((r) => r.status === "UP_TO_DATE").length;

  return (
    <div className="space-y-6">
      {/* Quick nav for providers/admins */}
      {!isPatient && (
        <div className="flex flex-wrap gap-3">
          <Link href="/dashboard/preventive-care/registry">
            <Button variant="outline">
              <Users className="h-4 w-4 mr-2" />
              Patient Registry
            </Button>
          </Link>
          <Link href="/dashboard/preventive-care/outreach">
            <Button variant="outline">
              <Send className="h-4 w-4 mr-2" />
              Outreach Tasks
            </Button>
          </Link>
          <Link href="/dashboard/preventive-care/reports">
            <Button variant="outline">
              <BarChart3 className="h-4 w-4 mr-2" />
              Reports
            </Button>
          </Link>
        </div>
      )}

      {/* Summary cards */}
      {!loading && records.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Overdue
              </CardTitle>
              <div className="p-2 rounded-lg bg-red-500/10">
                <AlertTriangle className="h-4 w-4 text-red-500" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tracking-tight">{overdue}</div>
              <p className="text-xs text-muted-foreground mt-1">Needs attention</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Due Soon
              </CardTitle>
              <div className="p-2 rounded-lg bg-amber-500/10">
                <Clock className="h-4 w-4 text-amber-500" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tracking-tight">{due}</div>
              <p className="text-xs text-muted-foreground mt-1">Within 30 days</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Up to Date
              </CardTitle>
              <div className="p-2 rounded-lg bg-emerald-500/10">
                <CheckCircle className="h-4 w-4 text-emerald-500" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tracking-tight">{upToDate}</div>
              <p className="text-xs text-muted-foreground mt-1">Completed</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Care checklist */}
      <div>
        <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
          <ClipboardList className="h-5 w-5" />
          {isPatient ? "Your Care Checklist" : "Care Records"}
        </h2>
        <CareChecklist
          records={records}
          isPatientView={isPatient}
          onStatusUpdate={updateStatus}
          loading={loading}
        />
      </div>

      {/* Activity log for patients */}
      {isPatient && (
        <ActivityLogList logs={logs} loading={logsLoading} />
      )}
    </div>
  );
}
