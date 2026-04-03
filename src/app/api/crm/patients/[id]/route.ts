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

    const patient = await prisma.patient.findUnique({
      where: { id },
      include: {
        contact: true,
        _count: {
          select: {
            conversations: true,
            appointments: true,
            feedbacks: true,
          },
        },
      },
    });

    if (!patient) {
      return errorResponse("Patient not found", 404);
    }

    return successResponse(patient);
  } catch (error) {
    console.error("GET /api/crm/patients/[id] error:", error);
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

    const existing = await prisma.patient.findUnique({ where: { id } });
    if (!existing) {
      return errorResponse("Patient not found", 404);
    }

    const updateData: Record<string, unknown> = {};

    if (body.name !== undefined) {
      if (!body.name || typeof body.name !== "string" || !body.name.trim()) {
        return errorResponse("Patient name cannot be empty");
      }
      updateData.name = body.name.trim();
    }
    if (body.phone !== undefined) updateData.phone = body.phone?.trim() || null;
    if (body.email !== undefined) updateData.email = body.email?.trim() || null;
    if (body.uhid !== undefined) updateData.uhid = body.uhid?.trim() || null;
    if (body.age !== undefined) updateData.age = body.age ? parseInt(String(body.age), 10) : null;
    if (body.gender !== undefined) updateData.gender = body.gender?.trim() || null;
    if (body.location !== undefined) updateData.location = body.location?.trim() || null;
    if (body.healthIssues !== undefined && Array.isArray(body.healthIssues)) {
      updateData.healthIssues = body.healthIssues;
    }
    if (body.contactId !== undefined) updateData.contactId = body.contactId;
    if (body.metadata !== undefined) updateData.metadata = body.metadata;

    const patient = await prisma.patient.update({
      where: { id },
      data: updateData,
    });

    return successResponse(patient, "Patient updated successfully");
  } catch (error) {
    console.error("PATCH /api/crm/patients/[id] error:", error);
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

    const existing = await prisma.patient.findUnique({ where: { id } });
    if (!existing) {
      return errorResponse("Patient not found", 404);
    }

    await prisma.patient.delete({ where: { id } });

    return successResponse(null, "Patient deleted successfully");
  } catch (error) {
    console.error("DELETE /api/crm/patients/[id] error:", error);
    return serverErrorResponse();
  }
}
