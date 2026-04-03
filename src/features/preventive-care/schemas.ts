import { z } from "zod";

// Care item CRUD
export const careItemSchema = z.object({
  name: z.string().min(1, "Name is required"),
  category: z.enum(["CANCER", "CARDIOVASCULAR", "IMMUNIZATION", "BEHAVIORAL", "METABOLIC", "GENERAL"]),
  description: z.string().optional(),
  frequencyMonths: z.coerce.number().int().min(0).default(12),
  minAge: z.coerce.number().int().min(0).nullable().optional(),
  maxAge: z.coerce.number().int().min(0).nullable().optional(),
  applicableSex: z.enum(["ALL", "MALE", "FEMALE"]).default("ALL"),
  isActive: z.boolean().default(true),
});

export type CareItemInput = z.infer<typeof careItemSchema>;

// Update care record status
export const updateCareRecordSchema = z.object({
  status: z.enum(["DUE", "OVERDUE", "UP_TO_DATE", "DECLINED", "NOT_APPLICABLE"]),
  lastCompletedDate: z.string().datetime().nullable().optional(),
  overrideNextDueDate: z.string().datetime().nullable().optional(),
  declineReason: z.string().nullable().optional(),
  orderingProviderId: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
});

export type UpdateCareRecordInput = z.infer<typeof updateCareRecordSchema>;

// Outreach task
export const createOutreachSchema = z.object({
  patientId: z.string().min(1),
  careRecordId: z.string().min(1),
  assignedToId: z.string().min(1),
  notes: z.string().optional(),
});

export const updateOutreachSchema = z.object({
  status: z.enum(["PENDING", "CONTACTED", "SCHEDULED", "COMPLETED"]),
  notes: z.string().nullable().optional(),
});

// Bulk outreach
export const bulkOutreachSchema = z.object({
  careRecordIds: z.array(z.string()).min(1),
  assignedToId: z.string().min(1),
});

// Registry filters
export const registryFilterSchema = z.object({
  category: z.enum(["CANCER", "CARDIOVASCULAR", "IMMUNIZATION", "BEHAVIORAL", "METABOLIC", "GENERAL"]).optional(),
  status: z.enum(["DUE", "OVERDUE", "UP_TO_DATE", "DECLINED", "NOT_APPLICABLE"]).optional(),
  providerId: z.string().optional(),
  ageMin: z.coerce.number().int().optional(),
  ageMax: z.coerce.number().int().optional(),
  search: z.string().optional(),
});
