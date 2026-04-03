import { NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import {
  successResponse,
  errorResponse,
  unauthorizedResponse,
  serverErrorResponse,
} from "@/lib/api-response";

type Params = { params: Promise<{ id: string }> };

/** PATCH /api/crm/tickets/[id] — update ticket status/priority */
export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const { id } = await params;

    const existing = await prisma.ticket.findUnique({ where: { id } });
    if (!existing) return errorResponse("Ticket not found", 404);

    const body = await req.json();
    const allowedFields = [
      "subject",
      "description",
      "status",
      "priority",
      "assignedToId",
    ];

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const updateData: Record<string, any> = {};

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updateData[field] = body[field];
      }
    }

    // If resolving, set resolvedAt
    if (body.status === "RESOLVED" && existing.status !== "RESOLVED") {
      updateData.resolvedAt = new Date();
    }

    // If re-opening, clear resolvedAt
    if (body.status && body.status !== "RESOLVED" && existing.status === "RESOLVED") {
      updateData.resolvedAt = null;
    }

    const ticket = await prisma.ticket.update({
      where: { id },
      data: updateData,
      include: {
        patient: { select: { id: true, name: true, phone: true } },
        contact: { select: { id: true, name: true, phone: true } },
        assignedTo: { select: { id: true, name: true } },
      },
    });

    return successResponse(ticket, "Ticket updated successfully");
  } catch (error) {
    console.error("[TICKET_PATCH]", error);
    return serverErrorResponse();
  }
}

/** DELETE /api/crm/tickets/[id] */
export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const { id } = await params;

    const existing = await prisma.ticket.findUnique({ where: { id } });
    if (!existing) return errorResponse("Ticket not found", 404);

    await prisma.ticket.delete({ where: { id } });

    return successResponse(null, "Ticket deleted successfully");
  } catch (error) {
    console.error("[TICKET_DELETE]", error);
    return serverErrorResponse();
  }
}
