"use client";

import { OutreachList } from "@/features/preventive-care/components";
import { useOutreachTasks } from "@/features/preventive-care/hooks";

export function OutreachClient() {
  const { tasks, loading, updateStatus } = useOutreachTasks();

  return <OutreachList tasks={tasks} loading={loading} onUpdateStatus={updateStatus} />;
}
