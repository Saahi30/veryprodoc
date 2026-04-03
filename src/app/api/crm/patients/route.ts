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
    const search = searchParams.get("search");

    const where: Prisma.PatientWhereInput = {};

    if (search) {
      const term = search.trim();
      where.OR = [
        { name: { contains: term, mode: "insensitive" } },
        { phone: { contains: term, mode: "insensitive" } },
        { email: { contains: term, mode: "insensitive" } },
        { uhid: { contains: term, mode: "insensitive" } },
      ];
    }

    const [patients, total] = await Promise.all([
      prisma.patient.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.patient.count({ where }),
    ]);

    return successResponse({ patients, total, page, pageSize });
  } catch (error) {
    console.error("GET /api/crm/patients error:", error);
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
    const { name, phone, email, uhid, age, gender, location, healthIssues } = body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return errorResponse("Patient name is required");
    }

    if (uhid) {
      const existing = await prisma.patient.findUnique({
        where: { uhid: uhid.trim() },
      });
      if (existing) {
        return errorResponse("A patient with this UHID already exists", 409);
      }
    }

    const patient = await prisma.patient.create({
      data: {
        name: name.trim(),
        phone: phone?.trim() || null,
        email: email?.trim() || null,
        uhid: uhid?.trim() || null,
        age: age ? parseInt(String(age), 10) : null,
        gender: gender?.trim() || null,
        location: location?.trim() || null,
        healthIssues: Array.isArray(healthIssues) ? healthIssues : [],
      },
    });

    return successResponse(patient, "Patient created successfully", 201);
  } catch (error) {
    console.error("POST /api/crm/patients error:", error);
    return serverErrorResponse();
  }
}
