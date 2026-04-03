import { NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import {
  successResponse,
  unauthorizedResponse,
  serverErrorResponse,
} from "@/lib/api-response";

/** GET /api/crm/tasks/analytics */
export async function GET(req: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const params = req.nextUrl.searchParams;
    const startDate = params.get("startDate");
    const endDate = params.get("endDate");

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: any = {};
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    // Total tasks created today
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const totalTasksToday = await prisma.task.count({
      where: {
        createdAt: { gte: todayStart, lte: todayEnd },
      },
    });

    // Group by type
    const byType = await prisma.task.groupBy({
      by: ["type"],
      where,
      _count: { type: true },
    });

    // Group by status
    const byStatus = await prisma.task.groupBy({
      by: ["status"],
      where,
      _count: { status: true },
    });

    // Group by priority
    const byPriority = await prisma.task.groupBy({
      by: ["priority"],
      where,
      _count: { priority: true },
    });

    return successResponse({
      totalTasksToday,
      byType: byType.map((item) => ({
        type: item.type,
        count: item._count.type,
      })),
      byStatus: byStatus.map((item) => ({
        status: item.status,
        count: item._count.status,
      })),
      byPriority: byPriority.map((item) => ({
        priority: item.priority,
        count: item._count.priority,
      })),
    });
  } catch (error) {
    console.error("[TASKS_ANALYTICS_GET]", error);
    return serverErrorResponse();
  }
}
