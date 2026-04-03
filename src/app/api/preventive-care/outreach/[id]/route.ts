import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { updateOutreachSchema } from "@/features/preventive-care/schemas";
import {
  successResponse,
  errorResponse,
  unauthorizedResponse,
  forbiddenResponse,
  notFoundResponse,
  serverErrorResponse,
} from "@/lib/api-response";

type Params = { params: Promise<{ id: string }> };

/** PATCH /api/preventive-care/outreach/[id] — update task status */
export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const role = user.user_metadata?.role as string;
    if (role === "PATIENT") return forbiddenResponse();

    const existing = await prisma.outreachTask.findUnique({ where: { id } });
    if (!existing) return notFoundResponse("Outreach task");

    // Providers can only update tasks assigned to them
    if (role === "PROVIDER" && existing.assignedToId !== user.id) return forbiddenResponse();

    const body = await req.json();
    const parsed = updateOutreachSchema.safeParse(body);
    if (!parsed.success) return errorResponse(parsed.error.issues[0].message, 422);

    const task = await prisma.outreachTask.update({
      where: { id },
      data: {
        status: parsed.data.status,
        notes: parsed.data.notes ?? existing.notes,
      },
      include: {
        patient: { select: { id: true, name: true, email: true } },
        careRecord: { include: { careItem: true } },
        assignedTo: { select: { id: true, name: true } },
      },
    });

    await prisma.activityLog.create({
      data: {
        patientId: existing.patientId,
        careRecordId: existing.careRecordId,
        outreachTaskId: id,
        action: `Outreach status updated to ${parsed.data.status.toLowerCase()}`,
        performedById: user.id,
      },
    });

    return successResponse(task, "Outreach task updated");
  } catch (error) {
    console.error("[OUTREACH_PATCH]", error);
    return serverErrorResponse();
  }
}
