import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  successResponse,
  unauthorizedResponse,
  serverErrorResponse,
} from "@/lib/api-response";
import { Prisma } from "@prisma/client";

/** GET /api/crm/promotions/analytics — broadcast analytics with delivery stats */
export async function GET(req: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const { searchParams } = new URL(req.url);
    const channel = searchParams.get("channel");

    const where: Prisma.BroadcastWhereInput = {};

    if (channel && ["WHATSAPP", "VOICE"].includes(channel)) {
      where.channel = channel as Prisma.EnumChannelTypeFilter;
    }

    const broadcasts = await prisma.broadcast.findMany({
      where,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        channel: true,
        contactCount: true,
        sentCount: true,
        deliveredCount: true,
        readCount: true,
        failedCount: true,
        status: true,
        scheduledAt: true,
        createdAt: true,
      },
    });

    const analytics = broadcasts.map((b) => {
      const totalContacts = b.contactCount || 0;
      return {
        id: b.id,
        name: b.name,
        channel: b.channel,
        totalContacts,
        sentPercent: totalContacts > 0 ? Math.round((b.sentCount / totalContacts) * 100) : 0,
        deliveredPercent: totalContacts > 0 ? Math.round((b.deliveredCount / totalContacts) * 100) : 0,
        readPercent: totalContacts > 0 ? Math.round((b.readCount / totalContacts) * 100) : 0,
        failedCount: b.failedCount,
        status: b.status,
        scheduledAt: b.scheduledAt,
        createdAt: b.createdAt,
      };
    });

    return successResponse(analytics);
  } catch (error) {
    console.error("[ANALYTICS_GET]", error);
    return serverErrorResponse();
  }
}
