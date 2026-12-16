import { NextRequest, NextResponse } from "next/server";
import { safeRedirectPath } from "@/lib/access";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const requestedPath = request.nextUrl.searchParams.get("next") ?? "/";
  const nextPath = safeRedirectPath(requestedPath);
  const code = request.nextUrl.searchParams.get("code");
  const supabase = await createClient();

  if (!code || !supabase) {
    return NextResponse.redirect(new URL("/login?error=callback", request.url));
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(new URL("/login?error=callback", request.url));
  }

  return NextResponse.redirect(new URL(nextPath, request.url));
}