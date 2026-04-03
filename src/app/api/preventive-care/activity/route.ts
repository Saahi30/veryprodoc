import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  successResponse,
  unauthorizedResponse,
  forbiddenResponse,
  serverErrorResponse,
} from "@/lib/api-response";

/** GET /api/preventive-care/activity?patientId=... — activity log per patient */
export async function GET(req: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const role = user.user_metadata?.role as string;
    const patientId = req.nextUrl.searchParams.get("patientId");
    const targetId = role === "PATIENT" ? user.id : patientId;

    if (!targetId) return successResponse([]);
    if (role === "PATIENT" && targetId !== user.id) return forbiddenResponse();

    const logs = await prisma.activityLog.findMany({
      where: { patientId: targetId },
      include: {
        performedBy: { select: { id: true, name: true } },
        careRecord: { include: { careItem: { select: { name: true } } } },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    return successResponse(logs);
  } catch (error) {
    console.error("[ACTIVITY_GET]", error);
    return serverErrorResponse();
  }
}
