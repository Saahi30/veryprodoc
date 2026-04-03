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

/** GET /api/crm/tickets — list tickets with filters, search, pagination */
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
    const priority = params.get("priority");
    const search = params.get("search");

    const where: Prisma.TicketWhereInput = {};

    if (
      status &&
      ["OPEN", "IN_PROGRESS", "ESCALATED", "RESOLVED"].includes(status)
    ) {
      where.status = status as Prisma.EnumTicketStatusFilter;
    }

    if (
      priority &&
      ["LOW", "MEDIUM", "HIGH", "URGENT"].includes(priority)
    ) {
      where.priority = priority as Prisma.EnumTicketPriorityFilter;
    }

    if (search && search.trim()) {
      const term = search.trim();
      where.OR = [
        { subject: { contains: term, mode: "insensitive" } },
        { ticketNumber: { contains: term, mode: "insensitive" } },
      ];
    }

    const [tickets, total, statusCounts] = await Promise.all([
      prisma.ticket.findMany({
        where,
        include: {
          patient: {
            select: { id: true, name: true, phone: true },
          },
          contact: {
            select: { id: true, name: true, phone: true },
          },
          assignedTo: {
            select: { id: true, name: true },
          },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.ticket.count({ where }),
      Promise.all([
        prisma.ticket.count({ where: { status: "OPEN" } }),
        prisma.ticket.count({ where: { status: "IN_PROGRESS" } }),
        prisma.ticket.count({ where: { status: "ESCALATED" } }),
        prisma.ticket.count({ where: { status: "RESOLVED" } }),
      ]),
    ]);

    return successResponse({
      tickets,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
      statusCounts: {
        OPEN: statusCounts[0],
        IN_PROGRESS: statusCounts[1],
        ESCALATED: statusCounts[2],
        RESOLVED: statusCounts[3],
      },
    });
  } catch (error) {
    console.error("[TICKETS_GET]", error);
    return serverErrorResponse();
  }
}

/** POST /api/crm/tickets — create a new ticket with auto-generated ticket number */
export async function POST(req: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const body = await req.json();
    const { subject, description, priority, patientId, contactId, assignedToId } = body;

    if (!subject) {
      return errorResponse("Subject is required");
    }

    // Auto-generate ticket number
    const lastTicket = await prisma.ticket.findFirst({
      orderBy: { createdAt: "desc" },
      select: { ticketNumber: true },
    });

    let nextNumber = 1;
    if (lastTicket?.ticketNumber) {
      const match = lastTicket.ticketNumber.match(/TKT-(\d+)/);
      if (match) {
        nextNumber = parseInt(match[1], 10) + 1;
      }
    }

    const ticketNumber = `TKT-${String(nextNumber).padStart(3, "0")}`;

    const ticket = await prisma.ticket.create({
      data: {
        subject,
        ticketNumber,
        description: description || null,
        priority: priority || "MEDIUM",
        status: "OPEN",
        patientId: patientId || null,
        contactId: contactId || null,
        assignedToId: assignedToId || null,
      },
      include: {
        patient: { select: { id: true, name: true, phone: true } },
        contact: { select: { id: true, name: true, phone: true } },
        assignedTo: { select: { id: true, name: true } },
      },
    });

    return successResponse(ticket, "Ticket created successfully", 201);
  } catch (error) {
    console.error("[TICKETS_POST]", error);
    return serverErrorResponse();
  }
}
