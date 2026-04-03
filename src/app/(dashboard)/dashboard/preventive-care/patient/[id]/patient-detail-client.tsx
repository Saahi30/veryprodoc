"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CareChecklist, ActivityLogList } from "@/features/preventive-care/components";
import { useCareRecords, useActivityLog } from "@/features/preventive-care/hooks";
import { ArrowLeft } from "lucide-react";

type Props = {
  patientId: string;
  currentUserId: string;
};

export function PatientDetailClient({ patientId }: Props) {
  const { records, loading, updateStatus } = useCareRecords(patientId);
  const { logs, loading: logsLoading } = useActivityLog(patientId);

  const patientName = records[0]?.patient?.name ?? records[0]?.patient?.email ?? "Patient";

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/preventive-care/registry">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {loading ? "Loading..." : patientName}
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Preventive care profile
          </p>
        </div>
      </div>

      <CareChecklist
        records={records}
        isPatientView={false}
        onStatusUpdate={updateStatus}
        loading={loading}
      />

      <ActivityLogList logs={logs} loading={logsLoading} />
    </div>
  );
}
