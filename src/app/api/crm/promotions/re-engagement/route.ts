import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  successResponse,
  errorResponse,
  unauthorizedResponse,
  serverErrorResponse,
} from "@/lib/api-response";

/** GET /api/crm/promotions/re-engagement — list re-engagement rules */
export async function GET() {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const rules = await prisma.reEngagementRule.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        engagedTemplate: {
          select: {
            id: true,
            name: true,
          },
        },
        notEngagedTemplate: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return successResponse(rules);
  } catch (error) {
    console.error("[RE_ENGAGEMENT_GET]", error);
    return serverErrorResponse();
  }
}

/** POST /api/crm/promotions/re-engagement — create a re-engagement rule */
export async function POST(req: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const body = await req.json();
    const {
      templateName,
      engagedTemplateId,
      notEngagedTemplateId,
      delayMinutes,
      engagementOption,
      startDate,
      endDate,
    } = body;

    if (!templateName || !templateName.trim()) {
      return errorResponse("Template name is required");
    }

    const rule = await prisma.reEngagementRule.create({
      data: {
        templateName: templateName.trim(),
        engagedTemplateId: engagedTemplateId || null,
        notEngagedTemplateId: notEngagedTemplateId || null,
        delayMinutes: delayMinutes || 60,
        engagementOption: engagementOption || null,
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null,
        isActive: true,
      },
      include: {
        engagedTemplate: {
          select: {
            id: true,
            name: true,
          },
        },
        notEngagedTemplate: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return successResponse(rule, "Re-engagement rule created successfully", 201);
  } catch (error) {
    console.error("[RE_ENGAGEMENT_POST]", error);
    return serverErrorResponse();
  }
}
