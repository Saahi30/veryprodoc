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

export async function GET(request: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const { searchParams } = request.nextUrl;
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const pageSize = Math.min(
      100,
      Math.max(1, parseInt(searchParams.get("pageSize") || "50", 10))
    );
    const status = searchParams.get("status");
    const search = searchParams.get("search");
    const list = searchParams.get("list");

    const where: Prisma.ContactWhereInput = {};

    if (status && ["ACTIVE", "UNSUBSCRIBED", "BLOCKED"].includes(status)) {
      where.status = status as "ACTIVE" | "UNSUBSCRIBED" | "BLOCKED";
    }

    if (search) {
      const term = search.trim();
      where.OR = [
        { phone: { contains: term, mode: "insensitive" } },
        { name: { contains: term, mode: "insensitive" } },
        { tags: { has: term } },
      ];
    }

    if (list) {
      where.lists = { has: list };
    }

    const [contacts, total] = await Promise.all([
      prisma.contact.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.contact.count({ where }),
    ]);

    return successResponse({ contacts, total, page, pageSize });
  } catch (error) {
    console.error("GET /api/crm/contacts error:", error);
    return serverErrorResponse();
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const body = await request.json();
    const { name, phone, email, tags, lists, status } = body;

    if (!phone || typeof phone !== "string" || !phone.trim()) {
      return errorResponse("Phone number is required");
    }

    const existing = await prisma.contact.findFirst({
      where: { phone: phone.trim() },
    });
    if (existing) {
      return errorResponse("A contact with this phone number already exists", 409);
    }

    const contact = await prisma.contact.create({
      data: {
        name: name?.trim() || null,
        phone: phone.trim(),
        email: email?.trim() || null,
        tags: Array.isArray(tags) ? tags : [],
        lists: Array.isArray(lists) ? lists : [],
        status: status && ["ACTIVE", "UNSUBSCRIBED", "BLOCKED"].includes(status)
          ? status
          : "ACTIVE",
      },
    });

    return successResponse(contact, "Contact created successfully", 201);
  } catch (error) {
    console.error("POST /api/crm/contacts error:", error);
    return serverErrorResponse();
  }
}
