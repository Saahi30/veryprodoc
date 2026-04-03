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

/** GET /api/crm/feedbacks — list feedbacks with filters + analytics summary */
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
    const department = params.get("department");
    const rating = params.get("rating");
    const dateFrom = params.get("dateFrom");
    const dateTo = params.get("dateTo");
    const search = params.get("search");

    const where: Prisma.FeedbackWhereInput = {};

    if (department && department !== "ALL") {
      where.department = department;
    }

    if (rating && rating !== "ALL") {
      where.rating = parseFloat(rating);
    }

    if (dateFrom || dateTo) {
      where.createdAt = {};
      if (dateFrom) where.createdAt.gte = new Date(dateFrom);
      if (dateTo) where.createdAt.lte = new Date(dateTo + "T23:59:59.999Z");
    }

    if (search && search.trim()) {
      where.comments = { contains: search.trim(), mode: "insensitive" };
    }

    const [feedbacks, total, allFeedbacks, actionRequiredCount, schedules] =
      await Promise.all([
        prisma.feedback.findMany({
          where,
          include: {
            patient: {
              select: { id: true, name: true, phone: true },
            },
            contact: {
              select: { id: true, name: true, phone: true },
            },
          },
          orderBy: { createdAt: "desc" },
          skip: (page - 1) * pageSize,
          take: pageSize,
        }),
        prisma.feedback.count({ where }),
        prisma.feedback.findMany({
          where,
          select: { rating: true, replyGiven: true },
        }),
        prisma.feedback.count({ where: { ...where, actionRequired: true } }),
        prisma.feedbackSchedule.findMany({
          orderBy: { createdAt: "desc" },
        }),
      ]);

    // Calculate analytics
    const ratingsWithValue = allFeedbacks.filter(
      (f) => f.rating !== null && f.rating !== undefined
    );
    const totalResponses = allFeedbacks.length;
    const repliedCount = allFeedbacks.filter((f) => f.replyGiven).length;
    const overallSatisfaction =
      ratingsWithValue.length > 0
        ? ratingsWithValue.reduce(
            (sum, f) => sum + Number(f.rating),
            0
          ) / ratingsWithValue.length
        : 0;
    const responseRate =
      totalResponses > 0 ? (repliedCount / totalResponses) * 100 : 0;

    // Fetch department performance from all matching feedbacks
    const deptFeedbacks = await prisma.feedback.findMany({
      where,
      select: { department: true, rating: true, createdAt: true },
    });

    const departmentPerformance: Record<string, { totalRating: number; count: number }> = {};
    for (const f of deptFeedbacks) {
      if (f.department && f.rating !== null) {
        if (!departmentPerformance[f.department]) {
          departmentPerformance[f.department] = { totalRating: 0, count: 0 };
        }
        departmentPerformance[f.department].totalRating += Number(f.rating);
        departmentPerformance[f.department].count += 1;
      }
    }

    const departmentStats = Object.entries(departmentPerformance).map(
      ([dept, data]) => ({
        department: dept,
        avgRating: data.count > 0 ? data.totalRating / data.count : 0,
        count: data.count,
      })
    );

    // Monthly trend (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    const trendFeedbacks = deptFeedbacks.filter(
      (f) => f.createdAt >= sixMonthsAgo && f.rating !== null
    );

    const monthlyTrend: Record<string, { totalRating: number; count: number }> = {};
    for (const f of trendFeedbacks) {
      const key = `${f.createdAt.getFullYear()}-${String(f.createdAt.getMonth() + 1).padStart(2, "0")}`;
      if (!monthlyTrend[key]) {
        monthlyTrend[key] = { totalRating: 0, count: 0 };
      }
      monthlyTrend[key].totalRating += Number(f.rating);
      monthlyTrend[key].count += 1;
    }

    const performanceTrend = Object.entries(monthlyTrend)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, data]) => ({
        month,
        avgRating: data.count > 0 ? data.totalRating / data.count : 0,
        count: data.count,
      }));

    // Get distinct departments for filter
    const departments = await prisma.feedback.findMany({
      select: { department: true },
      distinct: ["department"],
      where: { department: { not: null } },
    });

    return successResponse({
      feedbacks,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
      analytics: {
        overallSatisfaction: parseFloat(overallSatisfaction.toFixed(2)),
        totalResponses,
        responseRate: parseFloat(responseRate.toFixed(2)),
        actionRequired: actionRequiredCount,
      },
      departmentStats,
      performanceTrend,
      schedules,
      departments: departments
        .map((d) => d.department)
        .filter(Boolean) as string[],
    });
  } catch (error) {
    console.error("[FEEDBACKS_GET]", error);
    return serverErrorResponse();
  }
}

/** POST /api/crm/feedbacks — create feedback */
export async function POST(req: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const body = await req.json();
    const { patientId, contactId, rating, comments, department, waitTime, actionRequired } = body;

    if (!rating && !comments) {
      return errorResponse("Rating or comments are required");
    }

    const feedback = await prisma.feedback.create({
      data: {
        patientId: patientId || null,
        contactId: contactId || null,
        rating: rating ? parseFloat(rating) : null,
        comments: comments || null,
        department: department || null,
        waitTime: waitTime ? parseInt(waitTime, 10) : null,
        actionRequired: actionRequired || false,
      },
      include: {
        patient: { select: { id: true, name: true, phone: true } },
        contact: { select: { id: true, name: true, phone: true } },
      },
    });

    return successResponse(feedback, "Feedback created successfully", 201);
  } catch (error) {
    console.error("[FEEDBACKS_POST]", error);
    return serverErrorResponse();
  }
}
