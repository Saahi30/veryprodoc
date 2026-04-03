import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { careItemSchema } from "@/features/preventive-care/schemas";
import {
  successResponse,
  errorResponse,
  unauthorizedResponse,
  forbiddenResponse,
  serverErrorResponse,
} from "@/lib/api-response";

/** GET /api/preventive-care/care-items — list all care items */
export async function GET() {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const items = await prisma.preventiveCareItem.findMany({
      where: { isActive: true },
      orderBy: [{ category: "asc" }, { name: "asc" }],
    });

    return successResponse(items);
  } catch (error) {
    console.error("[CARE_ITEMS_GET]", error);
    return serverErrorResponse();
  }
}

/** POST /api/preventive-care/care-items — create a care item (ADMIN only) */
export async function POST(req: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const role = user.user_metadata?.role as string;
    if (role !== "ADMIN") return forbiddenResponse();

    const body = await req.json();
    const parsed = careItemSchema.safeParse(body);
    if (!parsed.success) return errorResponse(parsed.error.issues[0].message, 422);

    const item = await prisma.preventiveCareItem.create({ data: parsed.data });

    return successResponse(item, "Care item created", 201);
  } catch (error) {
    console.error("[CARE_ITEMS_POST]", error);
    return serverErrorResponse();
  }
}
