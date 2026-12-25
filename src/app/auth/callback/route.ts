import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/auth/routes";
import { siteUrl } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

/** Completes email confirmation and password recovery links (PKCE code exchange). */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const supabase = await createClient();
  const ok = Boolean(code && supabase && !(await supabase.auth.exchangeCodeForSession(code)).error);
  const path = ok ? safeNext(request.nextUrl.searchParams.get("next")) : "/login?message=bad-link";
  return NextResponse.redirect(new URL(path, siteUrl()));
}
