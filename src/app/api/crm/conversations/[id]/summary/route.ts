import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  successResponse,
  errorResponse,
  unauthorizedResponse,
  notFoundResponse,
  serverErrorResponse,
} from "@/lib/api-response";

/** GET /api/crm/conversations/[id]/summary — latest chat summary */
export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const { id } = params;

    const conversation = await prisma.conversation.findUnique({
      where: { id },
    });
    if (!conversation) return notFoundResponse("Conversation");

    const summary = await prisma.chatSummary.findFirst({
      where: { conversationId: id },
      orderBy: { createdAt: "desc" },
      include: {
        generatedBy: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    return successResponse(summary);
  } catch (error) {
    console.error("[SUMMARY_GET]", error);
    return serverErrorResponse();
  }
}

/** POST /api/crm/conversations/[id]/summary — save a chat summary */
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const { id } = params;

    const conversation = await prisma.conversation.findUnique({
      where: { id },
    });
    if (!conversation) return notFoundResponse("Conversation");

    const body = await req.json();
    const { summary } = body;

    if (!summary || typeof summary !== "string" || !summary.trim()) {
      return errorResponse("Summary text is required", 422);
    }

    const chatSummary = await prisma.chatSummary.create({
      data: {
        conversationId: id,
        summary: summary.trim(),
        generatedById: user.id,
      },
    });

    return successResponse(chatSummary, "Summary saved", 201);
  } catch (error) {
    console.error("[SUMMARY_POST]", error);
    return serverErrorResponse();
  }
}
