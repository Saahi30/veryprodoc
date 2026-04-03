import { NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import {
  successResponse,
  errorResponse,
  unauthorizedResponse,
  serverErrorResponse,
} from "@/lib/api-response";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const { id } = await context.params;

    const contact = await prisma.contact.findUnique({
      where: { id },
      include: {
        _count: {
          select: { conversations: true },
        },
      },
    });

    if (!contact) {
      return errorResponse("Contact not found", 404);
    }

    return successResponse(contact);
  } catch (error) {
    console.error("GET /api/crm/contacts/[id] error:", error);
    return serverErrorResponse();
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const { id } = await context.params;
    const body = await request.json();

    const existing = await prisma.contact.findUnique({ where: { id } });
    if (!existing) {
      return errorResponse("Contact not found", 404);
    }

    const updateData: Record<string, unknown> = {};

    if (body.name !== undefined) updateData.name = body.name?.trim() || null;
    if (body.phone !== undefined) {
      if (!body.phone || typeof body.phone !== "string" || !body.phone.trim()) {
        return errorResponse("Phone number cannot be empty");
      }
      updateData.phone = body.phone.trim();
    }
    if (body.email !== undefined) updateData.email = body.email?.trim() || null;
    if (body.tags !== undefined && Array.isArray(body.tags)) updateData.tags = body.tags;
    if (body.lists !== undefined && Array.isArray(body.lists)) updateData.lists = body.lists;
    if (body.status !== undefined) {
      if (!["ACTIVE", "UNSUBSCRIBED", "BLOCKED"].includes(body.status)) {
        return errorResponse("Invalid status value");
      }
      updateData.status = body.status;
    }
    if (body.avatarUrl !== undefined) updateData.avatarUrl = body.avatarUrl;
    if (body.metadata !== undefined) updateData.metadata = body.metadata;

    const contact = await prisma.contact.update({
      where: { id },
      data: updateData,
    });

    return successResponse(contact, "Contact updated successfully");
  } catch (error) {
    console.error("PATCH /api/crm/contacts/[id] error:", error);
    return serverErrorResponse();
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const { id } = await context.params;

    const existing = await prisma.contact.findUnique({ where: { id } });
    if (!existing) {
      return errorResponse("Contact not found", 404);
    }

    await prisma.contact.delete({ where: { id } });

    return successResponse(null, "Contact deleted successfully");
  } catch (error) {
    console.error("DELETE /api/crm/contacts/[id] error:", error);
    return serverErrorResponse();
  }
}
