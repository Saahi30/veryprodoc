import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  successResponse,
  unauthorizedResponse,
  forbiddenResponse,
  serverErrorResponse,
} from "@/lib/api-response";
import type { CareStatus, CareCategory } from "@prisma/client";

/** GET /api/preventive-care/registry — searchable, filterable patient registry */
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
    const category = sp.get("category") as CareCategory | null;
    const status = sp.get("status") as CareStatus | null;
    const providerId = sp.get("providerId");
    const search = sp.get("search");

    // Build care record filter
    const recordWhere: Record<string, unknown> = {};
    if (category) recordWhere.careItem = { category };
    if (status) recordWhere.status = status;
    if (providerId) recordWhere.orderingProviderId = providerId;

    // For providers, only show patients they manage
    if (role === "PROVIDER") {
      recordWhere.orderingProviderId = user.id;
    }

    // Get patients with care records matching filters
    const patients = await prisma.user.findMany({
      where: {
        role: "PATIENT",
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { email: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
        patientCareRecords: { some: recordWhere },
      },
      select: {
        id: true,
        name: true,
        email: true,
        patientCareRecords: {
          where: recordWhere,
          include: {
            careItem: true,
            orderingProvider: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: { name: "asc" },
    });

    const registry = patients.map((p) => {
      const records = p.patientCareRecords;
      return {
        id: p.id,
        name: p.name,
        email: p.email,
        totalItems: records.length,
        upToDate: records.filter((r) => r.status === "UP_TO_DATE").length,
        due: records.filter((r) => r.status === "DUE").length,
        overdue: records.filter((r) => r.status === "OVERDUE").length,
        declined: records.filter((r) => r.status === "DECLINED").length,
        notApplicable: records.filter((r) => r.status === "NOT_APPLICABLE").length,
        careRecords: records,
      };
    });

    return successResponse(registry);
  } catch (error) {
    console.error("[REGISTRY_GET]", error);
    return serverErrorResponse();
  }
}
