import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/features/auth/schemas";
import { successResponse, errorResponse } from "@/lib/api-response";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * POST /api/auth/register
 * Creates a Supabase auth user + syncs a profile row in Postgres via Prisma.
 * Role defaults to PATIENT unless specified.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0].message, 422);
    }

    const { name, email, password } = parsed.data;
    const role = (body.role as string) ?? "PATIENT";

    const supabase = await createSupabaseServerClient();

    // Create user in Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name, role },
      },
    });

    if (authError) {
      return errorResponse(authError.message, 400);
    }

    if (!authData.user) {
      return errorResponse("Failed to create user", 500);
    }

    // Sync profile to Postgres via Prisma
    const user = await prisma.user.upsert({
      where: { id: authData.user.id },
      update: { name, email, role: role as "ADMIN" | "PROVIDER" | "PATIENT" },
      create: {
        id: authData.user.id,
        name,
        email,
        role: role as "ADMIN" | "PROVIDER" | "PATIENT",
      },
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    });

    return successResponse(
      user,
      "Account created — check your email to confirm.",
      201
    );
  } catch (error) {
    console.error("[REGISTER]", error);
    return errorResponse("Internal server error", 500);
  }
}
