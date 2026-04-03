import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  successResponse,
  errorResponse,
  unauthorizedResponse,
  serverErrorResponse,
} from "@/lib/api-response";
import { Prisma } from "@prisma/client";

/** GET /api/crm/promotions/broadcasts — list broadcasts with template info */
export async function GET(req: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const { searchParams } = new URL(req.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.max(1, Math.min(100, parseInt(searchParams.get("limit") || "10", 10)));
    const status = searchParams.get("status");
    const channel = searchParams.get("channel");

    const where: Prisma.BroadcastWhereInput = {};

    if (status && ["DRAFT", "SCHEDULED", "SENDING", "COMPLETED", "FAILED"].includes(status)) {
      where.status = status as Prisma.EnumBroadcastStatusFilter;
    }

    if (channel && ["WHATSAPP", "VOICE"].includes(channel)) {
      where.channel = channel as Prisma.EnumChannelTypeFilter;
    }

    const [broadcasts, total] = await Promise.all([
      prisma.broadcast.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          template: {
            select: {
              id: true,
              name: true,
              category: true,
              status: true,
            },
          },
          createdBy: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      }),
      prisma.broadcast.count({ where }),
    ]);

    return successResponse({
      broadcasts,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("[BROADCASTS_GET]", error);
    return serverErrorResponse();
  }
}

/** POST /api/crm/promotions/broadcasts — create a new broadcast */
export async function POST(req: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const body = await req.json();
    const { name, channel, templateId, scheduledAt, contactCount } = body;

    if (!name || !name.trim()) {
      return errorResponse("Broadcast name is required");
    }

    const broadcast = await prisma.broadcast.create({
      data: {
        name: name.trim(),
        channel: channel || "WHATSAPP",
        templateId: templateId || null,
        scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
        contactCount: contactCount || 0,
        status: scheduledAt ? "SCHEDULED" : "DRAFT",
        createdById: user.id,
      },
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

    return successResponse(broadcast, "Broadcast created successfully", 201);
  } catch (error) {
    console.error("[BROADCASTS_POST]", error);
    return serverErrorResponse();
  }
}
