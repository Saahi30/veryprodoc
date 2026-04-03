import { NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import {
  successResponse,
  errorResponse,
  unauthorizedResponse,
  serverErrorResponse,
} from "@/lib/api-response";

/** PATCH /api/crm/tasks/[id] */
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const { id } = params;

    const existing = await prisma.task.findUnique({ where: { id } });
    if (!existing) return errorResponse("Task not found", 404);

    const body = await req.json();

    const allowedFields = [
      "title",
      "description",
      "type",
      "leadName",
      "leadContact",
      "priority",
      "assignedToId",
      "startDate",
      "endDate",
      "status",
      "outcome",
      "source",
      "callQuality",
      "dispositions",
      "conversationId",
    ];

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const updateData: Record<string, any> = {};

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        if (field === "startDate" || field === "endDate") {
          updateData[field] = body[field] ? new Date(body[field]) : null;
        } else {
          updateData[field] = body[field];
        }
      }
    }

    // Track status changes in statusHistory
    if (body.status && body.status !== existing.status) {
      const history = Array.isArray(existing.statusHistory)
        ? existing.statusHistory
        : [];
      updateData.statusHistory = [
        ...history,
        {
          from: existing.status,
          to: body.status,
          changedAt: new Date().toISOString(),
          changedBy: user.id,
        },
      ];
    }

    const task = await prisma.task.update({
      where: { id },
      data: updateData,
      include: {
        assignedTo: { select: { id: true, name: true } },
        createdBy: { select: { id: true, name: true } },
      },
    });

    return successResponse(task, "Task updated successfully");
  } catch (error) {
    console.error("[TASKS_PATCH]", error);
    return serverErrorResponse();
  }
}

/** DELETE /api/crm/tasks/[id] */
export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const { id } = params;

    const existing = await prisma.task.findUnique({ where: { id } });
    if (!existing) return errorResponse("Task not found", 404);

    await prisma.task.delete({ where: { id } });

    return successResponse(null, "Task deleted successfully");
  } catch (error) {
    console.error("[TASKS_DELETE]", error);
    return serverErrorResponse();
  }
}
