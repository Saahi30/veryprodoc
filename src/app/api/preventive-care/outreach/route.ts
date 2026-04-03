import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  createOutreachSchema,
  bulkOutreachSchema,
} from "@/features/preventive-care/schemas";
import {
  successResponse,
  errorResponse,
  unauthorizedResponse,
  forbiddenResponse,
  serverErrorResponse,
} from "@/lib/api-response";

/** GET /api/preventive-care/outreach — list outreach tasks */
export async function GET(req: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const role = user.user_metadata?.role as string;
    if (role === "PATIENT") return forbiddenResponse();

    const status = req.nextUrl.searchParams.get("status");

    const where: Record<string, unknown> = {};
    if (role === "PROVIDER") where.assignedToId = user.id;
    if (status) where.status = status;

    const tasks = await prisma.outreachTask.findMany({
      where,
      include: {
        patient: { select: { id: true, name: true, email: true } },
        careRecord: { include: { careItem: true } },
        assignedTo: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return successResponse(tasks);
  } catch (error) {
    console.error("[OUTREACH_GET]", error);
    return serverErrorResponse();
  }
}

/** POST /api/preventive-care/outreach — create outreach task or bulk create */
export async function POST(req: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const role = user.user_metadata?.role as string;
    if (role === "PATIENT") return forbiddenResponse();

    const body = await req.json();

    // Bulk create
    if (body.careRecordIds) {
      const parsed = bulkOutreachSchema.safeParse(body);
      if (!parsed.success) return errorResponse(parsed.error.issues[0].message, 422);

      const records = await prisma.patientCareRecord.findMany({
        where: { id: { in: parsed.data.careRecordIds } },
        select: { id: true, patientId: true },
      });

      const tasks = records.map((r) => ({
        patientId: r.patientId,
        careRecordId: r.id,
        assignedToId: parsed.data.assignedToId,
        status: "PENDING" as const,
      }));

      await prisma.outreachTask.createMany({ data: tasks });

      return successResponse({ created: tasks.length }, "Outreach tasks created", 201);
    }

    // Single create
    const parsed = createOutreachSchema.safeParse(body);
    if (!parsed.success) return errorResponse(parsed.error.issues[0].message, 422);

    const task = await prisma.outreachTask.create({
      data: parsed.data,
      include: {
        patient: { select: { id: true, name: true, email: true } },
        careRecord: { include: { careItem: true } },
        assignedTo: { select: { id: true, name: true } },
      },
    });

    await prisma.activityLog.create({
      data: {
        patientId: parsed.data.patientId,
        careRecordId: parsed.data.careRecordId,
        outreachTaskId: task.id,
        action: "Outreach task created",
        performedById: user.id,
      },
    });

    return successResponse(task, "Outreach task created", 201);
  } catch (error) {
    console.error("[OUTREACH_POST]", error);
    return serverErrorResponse();
  }
}
