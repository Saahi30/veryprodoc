import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  successResponse,
  unauthorizedResponse,
  forbiddenResponse,
  serverErrorResponse,
} from "@/lib/api-response";
import type { CareCategory } from "@prisma/client";

/** GET /api/preventive-care/reports — reporting dashboard data */
export async function GET(req: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const role = user.user_metadata?.role as string;
    if (role === "PATIENT") return forbiddenResponse();

    const sp = req.nextUrl.searchParams;
    const providerId = sp.get("providerId");
    const category = sp.get("category") as CareCategory | null;

    const recordWhere: Record<string, unknown> = {};
    if (role === "PROVIDER") recordWhere.orderingProviderId = user.id;
    else if (providerId) recordWhere.orderingProviderId = providerId;
    if (category) recordWhere.careItem = { category };

    // Total distinct patients
    const allRecords = await prisma.patientCareRecord.findMany({
      where: recordWhere,
      include: { careItem: { select: { category: true } } },
    });

    const patientIdSet = new Set(allRecords.map((r) => r.patientId));
    const totalPatients = patientIdSet.size;

    const upToDateCount = allRecords.filter((r) => r.status === "UP_TO_DATE").length;
    const overdueCount = allRecords.filter((r) => r.status === "OVERDUE").length;
    const dueCount = allRecords.filter((r) => r.status === "DUE").length;
    const totalRecords = allRecords.length;

    const upToDatePercent = totalRecords > 0 ? Math.round((upToDateCount / totalRecords) * 100) : 0;

    // Outreach completion rate
    const outreachWhere: Record<string, unknown> = {};
    if (role === "PROVIDER") outreachWhere.assignedToId = user.id;
    else if (providerId) outreachWhere.assignedToId = providerId;

    const totalOutreach = await prisma.outreachTask.count({ where: outreachWhere });
    const completedOutreach = await prisma.outreachTask.count({
      where: { ...outreachWhere, status: "COMPLETED" },
    });
    const outreachCompletionRate =
      totalOutreach > 0 ? Math.round((completedOutreach / totalOutreach) * 100) : 0;

    // By category breakdown
    const categories: CareCategory[] = [
      "CANCER",
      "CARDIOVASCULAR",
      "IMMUNIZATION",
      "BEHAVIORAL",
      "METABOLIC",
      "GENERAL",
    ];
    const byCategory = categories.map((cat) => {
      const catRecords = allRecords.filter((r) => r.careItem.category === cat);
      return {
        category: cat,
        total: catRecords.length,
        upToDate: catRecords.filter((r) => r.status === "UP_TO_DATE").length,
        overdue: catRecords.filter((r) => r.status === "OVERDUE").length,
      };
    });

    // Monthly completions (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const completions = await prisma.patientCareRecord.findMany({
      where: {
        ...recordWhere,
        status: "UP_TO_DATE",
        lastCompletedDate: { gte: sixMonthsAgo },
      },
      select: { lastCompletedDate: true },
    });

    const monthlyMap = new Map<string, number>();
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      monthlyMap.set(key, 0);
    }

    completions.forEach((c) => {
      if (c.lastCompletedDate) {
        const key = `${c.lastCompletedDate.getFullYear()}-${String(c.lastCompletedDate.getMonth() + 1).padStart(2, "0")}`;
        if (monthlyMap.has(key)) {
          monthlyMap.set(key, (monthlyMap.get(key) ?? 0) + 1);
        }
      }
    });

    const monthlyCompletions = Array.from(monthlyMap.entries()).map(([month, count]) => ({
      month,
      count,
    }));

    return successResponse({
      totalPatients,
      upToDatePercent,
      overdueCount,
      dueCount,
      outreachCompletionRate,
      byCategory,
      monthlyCompletions,
    });
  } catch (error) {
    console.error("[REPORTS_GET]", error);
    return serverErrorResponse();
  }
}
