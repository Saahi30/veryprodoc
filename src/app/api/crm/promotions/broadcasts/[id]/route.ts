import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  successResponse,
  errorResponse,
  unauthorizedResponse,
  serverErrorResponse,
} from "@/lib/api-response";

/** GET /api/crm/promotions/broadcasts/[id] — get single broadcast */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const { id } = await params;

    const broadcast = await prisma.broadcast.findUnique({
      where: { id },
      include: {
        template: {
          select: {
            id: true,
            name: true,
            category: true,
            status: true,
            content: true,
          },
        },
        createdBy: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!broadcast) {
      return errorResponse("Broadcast not found", 404);
    }

    return successResponse(broadcast);
  } catch (error) {
    console.error("[BROADCAST_GET]", error);
    return serverErrorResponse();
  }
}

/** PATCH /api/crm/promotions/broadcasts/[id] — update a broadcast */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const { id } = await params;
    const body = await req.json();

    const existing = await prisma.broadcast.findUnique({ where: { id } });
    if (!existing) {
      return errorResponse("Broadcast not found", 404);
    }

    const updateData: Record<string, unknown> = {};
    if (body.name !== undefined) updateData.name = body.name.trim();
    if (body.channel !== undefined) updateData.channel = body.channel;
    if (body.templateId !== undefined) updateData.templateId = body.templateId;
    if (body.scheduledAt !== undefined) updateData.scheduledAt = body.scheduledAt ? new Date(body.scheduledAt) : null;
    if (body.contactCount !== undefined) updateData.contactCount = body.contactCount;
    if (body.sentCount !== undefined) updateData.sentCount = body.sentCount;
    if (body.deliveredCount !== undefined) updateData.deliveredCount = body.deliveredCount;
    if (body.readCount !== undefined) updateData.readCount = body.readCount;
    if (body.failedCount !== undefined) updateData.failedCount = body.failedCount;
    if (body.status !== undefined) updateData.status = body.status;

    const broadcast = await prisma.broadcast.update({
      where: { id },
      data: updateData,
      include: {
        template: {
          select: {
            id: true,
            name: true,
            category: true,
          },
        },
      },
    });

    return successResponse(broadcast, "Broadcast updated successfully");
  } catch (error) {
    console.error("[BROADCAST_PATCH]", error);
    return serverErrorResponse();
  }
}

/** DELETE /api/crm/promotions/broadcasts/[id] — delete a broadcast */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const { id } = await params;

    const existing = await prisma.broadcast.findUnique({ where: { id } });
    if (!existing) {
      return errorResponse("Broadcast not found", 404);
    }

    await prisma.broadcast.delete({ where: { id } });

    return successResponse(null, "Broadcast deleted successfully");
  } catch (error) {
    console.error("[BROADCAST_DELETE]", error);
    return serverErrorResponse();
  }
}
