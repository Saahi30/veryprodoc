import { NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import {
  successResponse,
  errorResponse,
  unauthorizedResponse,
  serverErrorResponse,
} from "@/lib/api-response";
import { Prisma } from "@prisma/client";

/** GET /api/crm/appointments — list appointments with search, filter, pagination */
export async function GET(req: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const params = req.nextUrl.searchParams;
    const page = Math.max(1, parseInt(params.get("page") || "1", 10));
    const pageSize = Math.max(
      1,
      Math.min(100, parseInt(params.get("pageSize") || "10", 10))
    );
    const status = params.get("status");
    const search = params.get("search");

    const where: Prisma.AppointmentWhereInput = {};

    if (
      status &&
      ["SCHEDULED", "CONFIRMED", "COMPLETED", "CANCELLED", "NO_SHOW"].includes(
        status
      )
    ) {
      where.status = status as Prisma.EnumAppointmentStatusFilter;
    }

    if (search && search.trim()) {
      const term = search.trim();
      where.OR = [
        { name: { contains: term, mode: "insensitive" } },
        { phone: { contains: term, mode: "insensitive" } },
        { uhid: { contains: term, mode: "insensitive" } },
      ];
    }

    const [appointments, total] = await Promise.all([
      prisma.appointment.findMany({
        where,
        include: {
          patient: {
            select: { id: true, name: true, phone: true, uhid: true },
          },
        },
        orderBy: { appointmentDate: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.appointment.count({ where }),
    ]);

    return successResponse({
      appointments,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    });
  } catch (error) {
    console.error("[APPOINTMENTS_GET]", error);
    return serverErrorResponse();
  }
}

/** POST /api/crm/appointments — create a new appointment */
export async function POST(req: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const body = await req.json();
    const { name, phone, uhid, appointmentDate, appointmentWith, notes, patientId } = body;

    if (!name || !appointmentDate) {
      return errorResponse("Name and appointment date are required");
    }

    const appointment = await prisma.appointment.create({
      data: {
        name,
        phone: phone || null,
        uhid: uhid || null,
        appointmentDate: new Date(appointmentDate),
        appointmentWith: appointmentWith || null,
        notes: notes || null,
        patientId: patientId || null,
        status: "SCHEDULED",
      },
      include: {
        patient: {
          select: { id: true, name: true, phone: true, uhid: true },
        },
      },
    });

    return successResponse(appointment, "Appointment created successfully", 201);
  } catch (error) {
    console.error("[APPOINTMENTS_POST]", error);
    return serverErrorResponse();
  }
}
