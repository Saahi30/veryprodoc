import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  successResponse,
  unauthorizedResponse,
  serverErrorResponse,
} from "@/lib/api-response";
import { Prisma } from "@prisma/client";

/** GET /api/crm/conversations — list conversations with contact details */
export async function GET(req: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") || "ALL";
    const search = searchParams.get("search") || "";

    const where: Prisma.ConversationWhereInput = {};

    if (status === "ACTIVE" || status === "INACTIVE") {
      where.status = status;
    }

    if (search.trim()) {
      where.contact = {
        OR: [
          { name: { contains: search.trim(), mode: "insensitive" } },
          { phone: { contains: search.trim(), mode: "insensitive" } },
        ],
      };
    }

    const conversations = await prisma.conversation.findMany({
      where,
      orderBy: { lastMessageAt: "desc" },
      include: {
        contact: {
          select: {
            id: true,
            name: true,
            phone: true,
            avatarUrl: true,
            status: true,
          },
        },
        patient: {
          select: {
            id: true,
            name: true,
            healthIssues: true,
          },
        },
      },
    });

    const data = conversations.map((conv) => ({
      id: conv.id,
      contactId: conv.contactId,
      contactName: conv.contact.name || "Unknown",
      contactPhone: conv.contact.phone,
      contactAvatar: conv.contact.avatarUrl,
      contactStatus: conv.contact.status,
      patientId: conv.patientId,
      patientName: conv.patient?.name || null,
      healthIssues: conv.patient?.healthIssues || [],
      channel: conv.channel,
      status: conv.status,
      sessionExpiresAt: conv.sessionExpiresAt,
      lastMessagePreview: conv.lastMessagePreview,
      lastMessageAt: conv.lastMessageAt,
      createdAt: conv.createdAt,
    }));

    return successResponse(data);
  } catch (error) {
    console.error("[CONVERSATIONS_GET]", error);
    return serverErrorResponse();
  }
}
