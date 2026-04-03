import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  successResponse,
  unauthorizedResponse,
  forbiddenResponse,
  serverErrorResponse,
} from "@/lib/api-response";

/** GET /api/preventive-care/care-records?patientId=... */
export async function GET(req: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const role = user.user_metadata?.role as string;
    const patientId = req.nextUrl.searchParams.get("patientId");

    // Patients can only see their own records
    const targetPatientId = role === "PATIENT" ? user.id : patientId;
    if (!targetPatientId) {
      // Providers/admins without a patientId get all their patients' records
      const where =
        role === "ADMIN"
          ? {}
          : { orderingProviderId: user.id };

      const records = await prisma.patientCareRecord.findMany({
        where,
        include: {
          careItem: true,
          patient: { select: { id: true, name: true, email: true } },
          orderingProvider: { select: { id: true, name: true } },
        },
        orderBy: [{ status: "asc" }, { nextDueDate: "asc" }],
      });

      return successResponse(records);
    }

    // Providers can only see records of patients they manage (or admins see all)
    if (role === "PROVIDER" && targetPatientId !== user.id) {
      const hasAccess = await prisma.patientCareRecord.findFirst({
        where: { patientId: targetPatientId, orderingProviderId: user.id },
      });
      // Allow access if provider has any records for this patient, or if no records exist yet
      if (!hasAccess) {
        // Check if there are any records at all for this patient
        const anyRecords = await prisma.patientCareRecord.count({
          where: { patientId: targetPatientId },
        });
        if (anyRecords > 0) return forbiddenResponse();
      }
    }

    const records = await prisma.patientCareRecord.findMany({
      where: { patientId: targetPatientId },
      include: {
        careItem: true,
        patient: { select: { id: true, name: true, email: true } },
        orderingProvider: { select: { id: true, name: true } },
      },
      orderBy: [{ status: "asc" }, { nextDueDate: "asc" }],
    });

    return successResponse(records);
  } catch (error) {
    console.error("[CARE_RECORDS_GET]", error);
    return serverErrorResponse();
  }
}

/**
 * POST /api/preventive-care/care-records/initialize
 * Initialize care records for a patient based on applicable care items.
 * Body: { patientId, age, sex }
 */
export async function POST(req: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const role = user.user_metadata?.role as string;
    if (role === "PATIENT") return forbiddenResponse();

    const { patientId, age, sex } = await req.json();
    if (!patientId) return successResponse(null, "patientId required");

    // Get applicable care items
    const items = await prisma.preventiveCareItem.findMany({
      where: {
        isActive: true,
        OR: [{ minAge: null }, { minAge: { lte: age ?? 999 } }],
      },
    });

    const applicableItems = items.filter((item) => {
      if (item.maxAge && age && age > item.maxAge) return false;
      if (item.applicableSex !== "ALL" && sex && item.applicableSex !== sex) return false;
      return true;
    });

    // Create records (skip existing)
    const existingIds = (
      await prisma.patientCareRecord.findMany({
        where: { patientId },
        select: { careItemId: true },
      })
    ).map((r) => r.careItemId);

    const newRecords = applicableItems
      .filter((item) => !existingIds.includes(item.id))
      .map((item) => ({
        patientId,
        careItemId: item.id,
        status: "DUE" as const,
        nextDueDate: new Date(),
        orderingProviderId: user.id,
      }));

    if (newRecords.length > 0) {
      await prisma.patientCareRecord.createMany({ data: newRecords });
    }

    // Log activity
    if (newRecords.length > 0) {
      await prisma.activityLog.create({
        data: {
          patientId,
          action: `Initialized ${newRecords.length} preventive care records`,
          performedById: user.id,
        },
      });
    }

    return successResponse(
      { created: newRecords.length, skipped: existingIds.length },
      "Care records initialized",
      201
    );
  } catch (error) {
    console.error("[CARE_RECORDS_POST]", error);
    return serverErrorResponse();
  }
}
