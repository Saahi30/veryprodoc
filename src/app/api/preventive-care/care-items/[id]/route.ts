import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { careItemSchema } from "@/features/preventive-care/schemas";
import {
  successResponse,
  errorResponse,
  unauthorizedResponse,
  forbiddenResponse,
  notFoundResponse,
  serverErrorResponse,
} from "@/lib/api-response";

type Params = { params: Promise<{ id: string }> };

/** GET /api/preventive-care/care-items/[id] */
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const item = await prisma.preventiveCareItem.findUnique({ where: { id } });
    if (!item) return notFoundResponse("Care item");

    return successResponse(item);
  } catch (error) {
    console.error("[CARE_ITEM_GET]", error);
    return serverErrorResponse();
  }
}

/** PUT /api/preventive-care/care-items/[id] — update (ADMIN only) */
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const role = user.user_metadata?.role as string;
    if (role !== "ADMIN") return forbiddenResponse();

    const body = await req.json();
    const parsed = careItemSchema.partial().safeParse(body);
    if (!parsed.success) return errorResponse(parsed.error.issues[0].message, 422);

    const item = await prisma.preventiveCareItem.update({
      where: { id },
      data: parsed.data,
    });

    return successResponse(item, "Care item updated");
  } catch (error) {
    console.error("[CARE_ITEM_PUT]", error);
    return serverErrorResponse();
  }
}

/** DELETE /api/preventive-care/care-items/[id] — soft delete (ADMIN only) */
export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const role = user.user_metadata?.role as string;
    if (role !== "ADMIN") return forbiddenResponse();

    await prisma.preventiveCareItem.update({
      where: { id },
      data: { isActive: false },
    });

    return successResponse(null, "Care item deactivated");
  } catch (error) {
    console.error("[CARE_ITEM_DELETE]", error);
    return serverErrorResponse();
  }
}
