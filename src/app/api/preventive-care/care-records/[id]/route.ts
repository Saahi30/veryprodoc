import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { updateCareRecordSchema } from "@/features/preventive-care/schemas";
import { calculateNextDueDate } from "@/features/preventive-care/utils";
import {
  successResponse,
  errorResponse,
  unauthorizedResponse,
  forbiddenResponse,
  notFoundResponse,
  serverErrorResponse,
} from "@/lib/api-response";

type Params = { params: Promise<{ id: string }> };

/** PATCH /api/preventive-care/care-records/[id] — update status */
export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const role = user.user_metadata?.role as string;

    const existing = await prisma.patientCareRecord.findUnique({
      where: { id },
      include: { careItem: true },
    });
    if (!existing) return notFoundResponse("Care record");

    // Patients can only update their own records
    if (role === "PATIENT" && existing.patientId !== user.id) return forbiddenResponse();

    const body = await req.json();
    const parsed = updateCareRecordSchema.safeParse(body);
    if (!parsed.success) return errorResponse(parsed.error.issues[0].message, 422);

    const data = parsed.data;

    // Auto-calculate next due date when marking as completed
    let nextDueDate = existing.nextDueDate;
    if (data.status === "UP_TO_DATE" && data.lastCompletedDate) {
      const completedDate = new Date(data.lastCompletedDate);
      nextDueDate = calculateNextDueDate(
        completedDate,
        existing.careItem.frequencyMonths,
        data.overrideNextDueDate ? new Date(data.overrideNextDueDate) : null
      );
    }

    const updated = await prisma.patientCareRecord.update({
      where: { id },
      data: {
        status: data.status,
        lastCompletedDate: data.lastCompletedDate ? new Date(data.lastCompletedDate) : existing.lastCompletedDate,
        nextDueDate,
        overrideNextDueDate: data.overrideNextDueDate ? new Date(data.overrideNextDueDate) : existing.overrideNextDueDate,
        declineReason: data.declineReason ?? existing.declineReason,
        orderingProviderId: data.orderingProviderId ?? existing.orderingProviderId,
        notes: data.notes ?? existing.notes,
      },
      include: {
        careItem: true,
        patient: { select: { id: true, name: true, email: true } },
        orderingProvider: { select: { id: true, name: true } },
      },
    });

    // Log activity
    const statusLabel = data.status.replace("_", " ").toLowerCase();
    await prisma.activityLog.create({
      data: {
        patientId: existing.patientId,
        careRecordId: id,
        action: `Marked "${existing.careItem.name}" as ${statusLabel}`,
        performedById: user.id,
      },
    });

    return successResponse(updated, "Care record updated");
  } catch (error) {
    console.error("[CARE_RECORD_PATCH]", error);
    return serverErrorResponse();
  }
}
