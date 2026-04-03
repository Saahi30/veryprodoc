import { NextRequest } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import {
  successResponse,
  errorResponse,
  unauthorizedResponse,
  serverErrorResponse,
} from "@/lib/api-response";

const createTaskSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  type: z.enum(["FOLLOW_UP", "CALL_BACK", "APPOINTMENT", "REFERRAL", "OTHER"]),
  leadName: z.string().optional(),
  leadContact: z.string().optional(),
  priority: z.enum(["LOWEST", "LOW", "MEDIUM", "HIGH", "HIGHEST"]),
  assignedToId: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  source: z.enum(["MANUAL", "AI_GENERATED", "SYSTEM"]).optional(),
});

/** GET /api/crm/tasks */
export async function GET(req: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const params = req.nextUrl.searchParams;
    const page = Math.max(1, parseInt(params.get("page") || "1", 10));
    const pageSize = Math.max(1, Math.min(100, parseInt(params.get("pageSize") || "10", 10)));
    const status = params.get("status");
    const priority = params.get("priority");
    const type = params.get("type");
    const source = params.get("source");
    const search = params.get("search");
    const startDate = params.get("startDate");
    const endDate = params.get("endDate");

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: any = {};

    if (status) where.status = status;
    if (priority) where.priority = priority;
    if (type) where.type = type;
    if (source) where.source = source;

    if (search) {
      where.OR = [
        { leadName: { contains: search, mode: "insensitive" } },
        { leadContact: { contains: search, mode: "insensitive" } },
      ];
    }

    if (startDate || endDate) {
      where.startDate = {};
      if (startDate) where.startDate.gte = new Date(startDate);
      if (endDate) where.startDate.lte = new Date(endDate);
    }

    const [tasks, total] = await Promise.all([
      prisma.task.findMany({
        where,
        include: {
          assignedTo: { select: { id: true, name: true } },
          createdBy: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.task.count({ where }),
    ]);

    return successResponse({
      tasks,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    });
  } catch (error) {
    console.error("[TASKS_GET]", error);
    return serverErrorResponse();
  }
}

/** POST /api/crm/tasks */
export async function POST(req: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const body = await req.json();
    const parsed = createTaskSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0].message, 422);
    }

    const data = parsed.data;

    const task = await prisma.task.create({
      data: {
        title: data.title,
        description: data.description,
        type: data.type,
        leadName: data.leadName,
        leadContact: data.leadContact,
        priority: data.priority,
        assignedToId: data.assignedToId || null,
        startDate: data.startDate ? new Date(data.startDate) : null,
        endDate: data.endDate ? new Date(data.endDate) : null,
        source: data.source || "MANUAL",
        createdById: user.id,
        status: "PENDING",
      },
      include: {
        assignedTo: { select: { id: true, name: true } },
        createdBy: { select: { id: true, name: true } },
      },
    });

    return successResponse(task, "Task created successfully", 201);
  } catch (error) {
    console.error("[TASKS_POST]", error);
    return serverErrorResponse();
  }
}
