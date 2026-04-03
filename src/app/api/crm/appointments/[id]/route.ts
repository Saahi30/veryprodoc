import { NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import {
  successResponse,
  errorResponse,
  unauthorizedResponse,
  serverErrorResponse,
} from "@/lib/api-response";

type Params = { params: Promise<{ id: string }> };

/** GET /api/crm/appointments/[id] */
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const { id } = await params;

    const appointment = await prisma.appointment.findUnique({
      where: { id },
      include: {
        patient: {
          select: { id: true, name: true, phone: true, uhid: true },
        },
      },
    });

    if (!appointment) return errorResponse("Appointment not found", 404);

    return successResponse(appointment);
  } catch (error) {
    console.error("[APPOINTMENT_GET]", error);
    return serverErrorResponse();
  }
}

/** PATCH /api/crm/appointments/[id] — update appointment */
export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const { id } = await params;

    const existing = await prisma.appointment.findUnique({ where: { id } });
    if (!existing) return errorResponse("Appointment not found", 404);

    const body = await req.json();
    const allowedFields = [
      "name",
      "phone",
      "uhid",
      "appointmentDate",
      "appointmentWith",
      "status",
      "notes",
      "patientId",
    ];

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const updateData: Record<string, any> = {};

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        if (field === "appointmentDate") {
          updateData[field] = body[field] ? new Date(body[field]) : null;
        } else {
          updateData[field] = body[field];
        }
      }
    }

    const appointment = await prisma.appointment.update({
      where: { id },
      data: updateData,
      include: {
        patient: {
          select: { id: true, name: true, phone: true, uhid: true },
        },
      },
    });

    return successResponse(appointment, "Appointment updated successfully");
  } catch (error) {
    console.error("[APPOINTMENT_PATCH]", error);
    return serverErrorResponse();
  }
}

/** DELETE /api/crm/appointments/[id] */
export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const { id } = await params;

    const existing = await prisma.appointment.findUnique({ where: { id } });
    if (!existing) return errorResponse("Appointment not found", 404);

    await prisma.appointment.delete({ where: { id } });

    return successResponse(null, "Appointment deleted successfully");
  } catch (error) {
    console.error("[APPOINTMENT_DELETE]", error);
    return serverErrorResponse();
  }
}
