import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  successResponse,
  unauthorizedResponse,
  notFoundResponse,
  forbiddenResponse,
  serverErrorResponse,
} from "@/lib/api-response";

/** GET /api/crm/conversations/[id] — single conversation with messages */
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
      include: {
        contact: {
          select: {
            id: true,
            name: true,
            phone: true,
            email: true,
            avatarUrl: true,
            status: true,
            tags: true,
            createdAt: true,
          },
        },
        patient: {
          select: {
            id: true,
            name: true,
            uhid: true,
            age: true,
            gender: true,
            healthIssues: true,
          },
        },
        messages: {
          orderBy: { createdAt: "asc" },
        },
        chatSummaries: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });

    if (!conversation) return notFoundResponse("Conversation");

    return successResponse(conversation);
  } catch (error) {
    console.error("[CONVERSATION_GET]", error);
    return serverErrorResponse();
  }
}

/** DELETE /api/crm/conversations/[id] — delete conversation (admin only) */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorizedResponse();

    const role = user.user_metadata?.role as string;
    if (role !== "ADMIN") return forbiddenResponse();

    const { id } = params;

    const conversation = await prisma.conversation.findUnique({
      where: { id },
    });
    if (!conversation) return notFoundResponse("Conversation");

    await prisma.conversation.delete({ where: { id } });

    return successResponse(null, "Conversation deleted");
  } catch (error) {
    console.error("[CONVERSATION_DELETE]", error);
    return serverErrorResponse();
  }
}
