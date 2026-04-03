import type {
  PreventiveCareItem,
  PatientCareRecord,
  OutreachTask,
  ActivityLog,
  User,
  CareCategory,
  CareStatus,
  OutreachStatus,
  ApplicableSex,
} from "@prisma/client";

export type {
  PreventiveCareItem,
  PatientCareRecord,
  OutreachTask,
  ActivityLog,
  CareCategory,
  CareStatus,
  OutreachStatus,
  ApplicableSex,
};

// Care record with joined relations
export type CareRecordWithDetails = PatientCareRecord & {
  careItem: PreventiveCareItem;
  patient: Pick<User, "id" | "name" | "email">;
  orderingProvider?: Pick<User, "id" | "name"> | null;
};

// Outreach task with joined relations
export type OutreachTaskWithDetails = OutreachTask & {
  patient: Pick<User, "id" | "name" | "email">;
  careRecord: PatientCareRecord & { careItem: PreventiveCareItem };
  assignedTo: Pick<User, "id" | "name">;
};

// Registry row — patient + their care gaps
export type RegistryPatient = {
  id: string;
  name: string | null;
  email: string;
  totalItems: number;
  upToDate: number;
  due: number;
  overdue: number;
  declined: number;
  notApplicable: number;
  careRecords: CareRecordWithDetails[];
};

// Reporting metrics
export type ReportMetrics = {
  totalPatients: number;
  upToDatePercent: number;
  overdueCount: number;
  dueCount: number;
  outreachCompletionRate: number;
  byCategory: { category: CareCategory; total: number; upToDate: number; overdue: number }[];
  monthlyCompletions: { month: string; count: number }[];
};
