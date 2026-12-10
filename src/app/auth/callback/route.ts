// OAuth callback: exchange the code for a session cookie, then ONBOARD the user
// by touching their workspace (getStore seeds it with the intro templates on
// first access), and send them on to where they were headed.

import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getStore } from "@/server/store-instance";
import { workspaceOf } from "@/server/identity";
import { safeNext } from "@/server/web-safety";
import { AUTH_CALLBACK_PATH, AUTH_RETURN_COOKIE, callbackNext } from "@/server/host-routing";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = new URL(safeNext(callbackNext(searchParams, request.cookies.get(AUTH_RETURN_COOKIE)?.value), origin));
  const retry = new URL("/login", origin);
  retry.searchParams.set("error", "auth");
  retry.searchParams.set("next", next.pathname + next.search + next.hash);
  let destination = retry;

  if (code) {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error && data.user) {
        destination = next;
        // Workspace seeding may be retried from onboarding if storage is unavailable.
        try { await getStore(workspaceOf(data.user.id)); } catch { /* sign-in already succeeded */ }
      }
    } catch {
      // A failed exchange should still return the browser to a retryable login page.
    }
  }
  const response = NextResponse.redirect(destination);
  response.cookies.set(AUTH_RETURN_COOKIE, "", { path: AUTH_CALLBACK_PATH, maxAge: 0 });
  return response;
}
