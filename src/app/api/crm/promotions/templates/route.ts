import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  successResponse,
  errorResponse,
  unauthorizedResponse,
  serverErrorResponse,
} from "@/lib/api-response";
import { Prisma } from "@prisma/client";

/** GET /api/crm/promotions/templates — list templates with pagination and filters */
export async function GET(req: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const { searchParams } = new URL(req.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.max(1, Math.min(100, parseInt(searchParams.get("limit") || "10", 10)));
    const category = searchParams.get("category");
    const status = searchParams.get("status");

    const where: Prisma.WhatsAppTemplateWhereInput = {};

    if (category && ["MARKETING", "AUTHENTICATION", "UTILITY"].includes(category)) {
      where.category = category as Prisma.EnumTemplateCategoryFilter;
    }

    if (status && ["APPROVED", "PENDING_APPROVAL", "REJECTED"].includes(status)) {
      where.status = status as Prisma.EnumTemplateStatusFilter;
    }

    const [templates, total] = await Promise.all([
      prisma.whatsAppTemplate.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.whatsAppTemplate.count({ where }),
    ]);

    return successResponse({
      templates,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("[TEMPLATES_GET]", error);
    return serverErrorResponse();
  }
}

/** POST /api/crm/promotions/templates — create a new template */
export async function POST(req: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const body = await req.json();
    const { name, category, language, content, headerContent, footerContent, buttons } = body;

    if (!name || !name.trim()) {
      return errorResponse("Template name is required");
    }

    const template = await prisma.whatsAppTemplate.create({
      data: {
        name: name.trim(),
        category: category || "MARKETING",
        language: language || "en",
        content: content || null,
        headerContent: headerContent || null,
        footerContent: footerContent || null,
        buttons: buttons || [],
        status: "PENDING_APPROVAL",
      },
    });

    return successResponse(template, "Template created successfully", 201);
  } catch (error) {
    console.error("[TEMPLATES_POST]", error);
    return serverErrorResponse();
  }
}
