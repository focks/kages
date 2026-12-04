// Edge middleware. Kages lives on one origin, getkages.com:
//  • app.getkages.com/<path> 308s to getkages.com/<path>, before anything else, so old links, CLIs and plugins
//    keep working (the decision is in server/host-routing, with its test).
//  • With auth on, refresh the Supabase session on every request and redirect signed-out users to /login,
//    EXCEPT the public surfaces (/login, /auth/*, /docs/*, /k/* Kage links, /r/* shared projects, /render
//    which only shows a document it is handed, /api/* which gate themselves). /k is public here because the
//    store decides who reads which Kage, including the owner of a private one.
//  • The apex root is the landing page for a signed-out visitor and the dashboard for a signed-in user, so the
//    session is read before that choice is made.
// When auth is OFF (no NEXT_PUBLIC Supabase vars, i.e. local/dev) nobody is signed in: no login, the apex root
// is the landing page and every other host's root is the dashboard.
//
// authEnabled is inlined (a plain env check) rather than imported from
// server/identity, to keep next/headers out of the edge bundle.

import { type NextRequest, NextResponse } from "next/server";
import { isPublicPath } from "./server/public-path";
import { legacyHostRedirect, showsLanding } from "./server/host-routing";
import { updateSession } from "@/lib/supabase/middleware";

function authEnabled(): boolean {
  return !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

function landing(request: NextRequest, response?: NextResponse): NextResponse {
  const url = request.nextUrl.clone();
  url.pathname = "/landing";
  const rewrite = NextResponse.rewrite(url);
  // Keep any refreshed session cookies the session check set, or the browser would hold stale tokens.
  response?.cookies.getAll().forEach(cookie => rewrite.cookies.set(cookie));
  return rewrite;
}

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const host = request.headers.get("host") ?? "";

  // 308 keeps the method and body, so an old client's POST to /api/* is replayed on the apex.
  const moved = legacyHostRedirect(host, request.nextUrl);
  if (moved) return NextResponse.redirect(moved, 308);

  if (!authEnabled()) return showsLanding(host, path, false) ? landing(request) : NextResponse.next();

  const { response, user } = await updateSession(request);
  if (showsLanding(host, path, !!user)) return landing(request, response);

  if (!user && !isPublicPath(path)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", path);
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  // Run on everything except static assets.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|woff2?)$).*)"],
};
