import { createSupabaseServerClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * OAuth callback route for Supabase social providers (e.g. Google).
 * Supabase redirects here after authentication with a code.
 * We exchange it for a session and redirect to dashboard.
 */
export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const next = requestUrl.searchParams.get("next") ?? "/dashboard";

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      return NextResponse.redirect(new URL(next, requestUrl.origin));
    }
  }

  // Auth error — redirect to login with error param
  return NextResponse.redirect(
    new URL("/login?error=oauth_callback_failed", requestUrl.origin)
  );
}
