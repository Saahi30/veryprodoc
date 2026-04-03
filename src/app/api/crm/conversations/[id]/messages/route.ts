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

/** GET /api/crm/conversations/[id]/messages — messages for a conversation */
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

    const messages = await prisma.message.findMany({
      where: { conversationId: id },
      orderBy: { createdAt: "asc" },
    });

    return successResponse(messages);
  } catch (error) {
    console.error("[MESSAGES_GET]", error);
    return serverErrorResponse();
  }
}

/** POST /api/crm/conversations/[id]/messages — create a new message */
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
    const { content, type = "TEXT", sender = "AGENT" } = body;

    if (!content || typeof content !== "string" || !content.trim()) {
      return errorResponse("Content is required", 422);
    }

    const validTypes = [
      "TEXT",
      "IMAGE",
      "FILE",
      "CARD",
      "FORM",
      "LOCATION",
      "BUTTON",
    ];
    const validSenders = ["PATIENT", "AGENT", "BOT", "SYSTEM"];

    if (!validTypes.includes(type)) {
      return errorResponse("Invalid message type", 422);
    }
    if (!validSenders.includes(sender)) {
      return errorResponse("Invalid sender type", 422);
    }

    const message = await prisma.message.create({
      data: {
        conversationId: id,
        content: content.trim(),
        type,
        sender,
        senderName: user.user_metadata?.name || user.email || "Agent",
      },
    });

    // Update conversation's lastMessageAt and lastMessagePreview
    const preview =
      content.trim().length > 100
        ? content.trim().slice(0, 100) + "..."
        : content.trim();

    await prisma.conversation.update({
      where: { id },
      data: {
        lastMessageAt: message.createdAt,
        lastMessagePreview: preview,
      },
    });

    return successResponse(message, "Message created", 201);
  } catch (error) {
    console.error("[MESSAGES_POST]", error);
    return serverErrorResponse();
  }
}
