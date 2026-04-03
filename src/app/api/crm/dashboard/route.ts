import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  successResponse,
  unauthorizedResponse,
  serverErrorResponse,
} from "@/lib/api-response";
import type { ChannelType } from "@prisma/client";

/** GET /api/crm/dashboard — conversation analytics data */
export async function GET(req: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const sp = req.nextUrl.searchParams;
    const startDateParam = sp.get("startDate");
    const endDateParam = sp.get("endDate");

    // Default: last 30 days
    const now = new Date();
    const endDate = endDateParam ? new Date(endDateParam + "T23:59:59.999Z") : now;
    const startDate = startDateParam
      ? new Date(startDateParam + "T00:00:00.000Z")
      : new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Calculate previous period (same duration before startDate)
    const periodMs = endDate.getTime() - startDate.getTime();
    const prevStart = new Date(startDate.getTime() - periodMs);
    const prevEnd = new Date(startDate.getTime() - 1);

    const dateFilter = { createdAt: { gte: startDate, lte: endDate } };
    const prevDateFilter = { createdAt: { gte: prevStart, lte: prevEnd } };

    // ── Total conversations + previous period ──
    const [totalConversations, prevTotalConversations] = await Promise.all([
      prisma.conversation.count({ where: dateFilter }),
      prisma.conversation.count({ where: prevDateFilter }),
    ]);

    const totalConversationsChange =
      prevTotalConversations > 0
        ? Math.round(
            ((totalConversations - prevTotalConversations) / prevTotalConversations) * 100
          )
        : 0;

    // ── Active users (distinct assigned agents) + previous period ──
    const [activeAgents, prevActiveAgents] = await Promise.all([
      prisma.conversation.findMany({
        where: { ...dateFilter, assignedAgentId: { not: null } },
        select: { assignedAgentId: true },
        distinct: ["assignedAgentId"],
      }),
      prisma.conversation.findMany({
        where: { ...prevDateFilter, assignedAgentId: { not: null } },
        select: { assignedAgentId: true },
        distinct: ["assignedAgentId"],
      }),
    ]);

    const activeUsers = activeAgents.length;
    const prevActiveUsers = prevActiveAgents.length;
    const activeUsersChange =
      prevActiveUsers > 0
        ? Math.round(((activeUsers - prevActiveUsers) / prevActiveUsers) * 100)
        : 0;

    // ── Channel breakdown ──
    const channels: ChannelType[] = ["WHATSAPP", "WEBCHAT", "VOICE"];
    const channelCounts = await Promise.all(
      channels.map((ch) =>
        prisma.conversation.count({ where: { ...dateFilter, channel: ch } })
      )
    );

    const channelBreakdown = channels.map((ch, i) => ({
      channel: ch,
      count: channelCounts[i],
      percentage:
        totalConversations > 0
          ? Math.round((channelCounts[i] / totalConversations) * 100)
          : 0,
    }));

    // ── Peak time (IST) — based on messages created in the period ──
    const messages = await prisma.message.findMany({
      where: dateFilter,
      select: { createdAt: true },
    });

    const hourCounts = new Array(24).fill(0);
    messages.forEach((m) => {
      // Convert to IST (UTC + 5:30)
      const istHour = (m.createdAt.getUTCHours() + 5 + Math.floor((m.createdAt.getUTCMinutes() + 30) / 60)) % 24;
      hourCounts[istHour]++;
    });

    const peakHourIndex = hourCounts.indexOf(Math.max(...hourCounts));
    const peakTime = `${peakHourIndex.toString().padStart(2, "0")}:00 IST`;

    // ── Conversations by time of day (hourly distribution in IST) ──
    const conversationsByHour = hourCounts.map((count, hour) => ({
      hour,
      label: `${hour.toString().padStart(2, "0")}:00`,
      count,
    }));

    // ── Conversation trends (daily counts by channel for the period) ──
    const allConversations = await prisma.conversation.findMany({
      where: dateFilter,
      select: { createdAt: true, channel: true },
    });

    const trendMap = new Map<string, { WHATSAPP: number; WEBCHAT: number; VOICE: number }>();

    // Initialize all days in the range
    const dayMs = 24 * 60 * 60 * 1000;
    const totalDays = Math.ceil(periodMs / dayMs);
    for (let i = 0; i < totalDays; i++) {
      const d = new Date(startDate.getTime() + i * dayMs);
      const key = d.toISOString().split("T")[0];
      trendMap.set(key, { WHATSAPP: 0, WEBCHAT: 0, VOICE: 0 });
    }

    allConversations.forEach((c) => {
      const key = c.createdAt.toISOString().split("T")[0];
      const entry = trendMap.get(key);
      if (entry) {
        entry[c.channel]++;
      }
    });

    const conversationTrends = Array.from(trendMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, counts]) => ({
        date,
        ...counts,
      }));

    // ── Top 5 recent conversations per channel ──
    const topConversations = await Promise.all(
      channels.map(async (ch) => {
        const convs = await prisma.conversation.findMany({
          where: { ...dateFilter, channel: ch },
          orderBy: { lastMessageAt: "desc" },
          take: 5,
          include: {
            contact: { select: { name: true, phone: true } },
            assignedAgent: { select: { name: true } },
          },
        });

        return {
          channel: ch,
          conversations: convs.map((c) => ({
            id: c.id,
            contactName: c.contact.name ?? c.contact.phone,
            agentName: c.assignedAgent?.name ?? "Unassigned",
            status: c.status,
            lastMessageAt: c.lastMessageAt,
            lastMessagePreview: c.lastMessagePreview,
          })),
        };
      })
    );

    return successResponse({
      totalConversations,
      totalConversationsChange,
      peakTime,
      activeUsers,
      activeUsersChange,
      channelBreakdown,
      conversationTrends,
      conversationsByHour,
      topConversations,
    });
  } catch (error) {
    console.error("[CRM_DASHBOARD_GET]", error);
    return serverErrorResponse();
  }
}
