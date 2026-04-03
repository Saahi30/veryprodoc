"use client";

import { useState, useEffect, useCallback } from "react";
import type { CareRecordWithDetails, OutreachTaskWithDetails, RegistryPatient, ReportMetrics } from "./types";
import type { PreventiveCareItem, CareStatus, OutreachStatus } from "@prisma/client";

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options);
  const json = await res.json();
  if (!json.success) throw new Error(json.error || "API error");
  return json.data as T;
}

export function useCareItems() {
  const [items, setItems] = useState<PreventiveCareItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<PreventiveCareItem[]>("/api/preventive-care/care-items")
      .then(setItems)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return { items, loading };
}

export function useCareRecords(patientId?: string) {
  const [records, setRecords] = useState<CareRecordWithDetails[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRecords = useCallback(() => {
    const url = patientId
      ? `/api/preventive-care/care-records?patientId=${patientId}`
      : "/api/preventive-care/care-records";
    setLoading(true);
    apiFetch<CareRecordWithDetails[]>(url)
      .then(setRecords)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [patientId]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const updateStatus = async (id: string, status: CareStatus, extra?: Record<string, unknown>) => {
    await apiFetch(`/api/preventive-care/care-records/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, ...extra }),
    });
    fetchRecords();
  };

  return { records, loading, updateStatus, refetch: fetchRecords };
}

export function useRegistry() {
  const [patients, setPatients] = useState<RegistryPatient[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRegistry = useCallback((params?: Record<string, string>) => {
    const sp = new URLSearchParams(params);
    setLoading(true);
    apiFetch<RegistryPatient[]>(`/api/preventive-care/registry?${sp}`)
      .then(setPatients)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchRegistry();
  }, [fetchRegistry]);

  const bulkOutreach = async (careRecordIds: string[], assignedToId: string) => {
    await apiFetch("/api/preventive-care/outreach", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ careRecordIds, assignedToId }),
    });
  };

  return { patients, loading, fetchRegistry, bulkOutreach };
}

export function useOutreachTasks() {
  const [tasks, setTasks] = useState<OutreachTaskWithDetails[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTasks = useCallback(() => {
    setLoading(true);
    apiFetch<OutreachTaskWithDetails[]>("/api/preventive-care/outreach")
      .then(setTasks)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const updateStatus = async (id: string, status: OutreachStatus) => {
    await apiFetch(`/api/preventive-care/outreach/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    fetchTasks();
  };

  return { tasks, loading, updateStatus, refetch: fetchTasks };
}

export function useReports() {
  const [metrics, setMetrics] = useState<ReportMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchReports = useCallback((params?: Record<string, string>) => {
    const sp = new URLSearchParams(params);
    setLoading(true);
    apiFetch<ReportMetrics>(`/api/preventive-care/reports?${sp}`)
      .then(setMetrics)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  return { metrics, loading, fetchReports };
}

export function useActivityLog(patientId?: string) {
  const [logs, setLogs] = useState<Array<{
    id: string;
    action: string;
    createdAt: string;
    performedBy: { id: string; name: string | null };
    careRecord?: { careItem: { name: string } } | null;
  }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!patientId) {
      setLogs([]);
      setLoading(false);
      return;
    }
    apiFetch(`/api/preventive-care/activity?patientId=${patientId}`)
      .then((data) => setLogs(data as typeof logs))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [patientId]);

  return { logs, loading };
}
