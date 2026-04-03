"use client";

import { ReportingDashboard } from "@/features/preventive-care/components";
import { useReports } from "@/features/preventive-care/hooks";

export function ReportsClient() {
  const { metrics, loading } = useReports();

  return <ReportingDashboard metrics={metrics} loading={loading} />;
}
