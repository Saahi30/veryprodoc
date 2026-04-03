import type { CareStatus } from "@prisma/client";

/**
 * Calculate the next due date from the last completed date and frequency.
 * frequencyMonths = 0 means one-time (no recurring due date).
 */
export function calculateNextDueDate(
  lastCompletedDate: Date | null,
  frequencyMonths: number,
  overrideDate?: Date | null
): Date | null {
  if (overrideDate) return overrideDate;
  if (frequencyMonths === 0) return null; // one-time, already done
  if (!lastCompletedDate) return new Date(); // never done, due now

  const next = new Date(lastCompletedDate);
  next.setMonth(next.getMonth() + frequencyMonths);
  return next;
}

/**
 * Determine status based on next due date.
 */
export function computeStatus(
  nextDueDate: Date | null,
  lastCompletedDate: Date | null,
  frequencyMonths: number
): CareStatus {
  if (!lastCompletedDate && frequencyMonths === 0) return "DUE"; // one-time, never done
  if (!nextDueDate && lastCompletedDate) return "UP_TO_DATE"; // one-time, completed
  if (!nextDueDate) return "DUE";

  const now = new Date();
  if (nextDueDate <= now) return "OVERDUE";

  // Due within 30 days
  const thirtyDaysFromNow = new Date();
  thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
  if (nextDueDate <= thirtyDaysFromNow) return "DUE";

  return "UP_TO_DATE";
}

/**
 * Status display config
 */
export const STATUS_CONFIG: Record<
  CareStatus,
  { label: string; color: string; bgColor: string }
> = {
  DUE: { label: "Due", color: "text-amber-700", bgColor: "bg-amber-100" },
  OVERDUE: { label: "Overdue", color: "text-red-700", bgColor: "bg-red-100" },
  UP_TO_DATE: { label: "Up to Date", color: "text-emerald-700", bgColor: "bg-emerald-100" },
  DECLINED: { label: "Declined", color: "text-gray-700", bgColor: "bg-gray-100" },
  NOT_APPLICABLE: { label: "N/A", color: "text-slate-500", bgColor: "bg-slate-100" },
};

export const CATEGORY_CONFIG: Record<
  string,
  { label: string; color: string; bgColor: string }
> = {
  CANCER: { label: "Cancer", color: "text-pink-700", bgColor: "bg-pink-100" },
  CARDIOVASCULAR: { label: "Cardiovascular", color: "text-red-700", bgColor: "bg-red-100" },
  IMMUNIZATION: { label: "Immunization", color: "text-blue-700", bgColor: "bg-blue-100" },
  BEHAVIORAL: { label: "Behavioral", color: "text-violet-700", bgColor: "bg-violet-100" },
  METABOLIC: { label: "Metabolic", color: "text-orange-700", bgColor: "bg-orange-100" },
  GENERAL: { label: "General", color: "text-teal-700", bgColor: "bg-teal-100" },
};
