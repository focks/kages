// Edge middleware. Kages lives on one origin, getkages.com:
//  • app.getkages.com/<path> 308s to getkages.com/<path>, before anything else, so old links, CLIs and plugins
//    keep working (the decision is in server/host-routing, with its test).
//  • With auth on, refresh the Supabase session on every request and redirect signed-out users to /login,
//    EXCEPT the public surfaces (/login, /auth/*, /docs/*, /k/* Kage links, /r/* shared projects, /render
//    which only shows a document it is handed, /api/* which gate themselves). /k is public here because the
//    store decides who reads which Kage, including the owner of a private one.
//  • /api/* skips the session refresh: each route verifies the session itself (server/identity), and running
//    Supabase's getUser here as well cost a second auth round trip (about 70 ms) on every API call. The route's
//    server client writes a refreshed cookie, so the session still stays fresh.
//  • `/` is the landing page for everyone (a route, not a middleware choice); the dashboard is /kages. Old
//    `/?id=` deep links 308 there.
//  • An OAuth `?code=` that Supabase dropped on the wrong path (its Site URL, when the callback URL is not on
//    its allow-list) is forwarded to /auth/callback, or the visitor would stay signed out on the landing page.
// When auth is OFF (no NEXT_PUBLIC Supabase vars, i.e. local/dev) nobody is signed in and nothing is gated.
//
// authEnabled is inlined (a plain env check) rather than imported from
// server/identity, to keep next/headers out of the edge bundle.

import { type NextRequest, NextResponse } from "next/server";
import { isPublicPath } from "./server/public-path";
import { authCodeRedirect, homeRedirect, legacyHostRedirect } from "./server/host-routing";
import { updateSession } from "@/lib/supabase/middleware";

function authEnabled(): boolean {
  return !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const host = request.headers.get("host") ?? "";

  // 308 keeps the method and body, so an old client's POST to /api/* is replayed on the apex.
  const moved = legacyHostRedirect(host, request.nextUrl);
  if (moved) return NextResponse.redirect(moved, 308);
  const home = homeRedirect(request.nextUrl);
  if (home) return NextResponse.redirect(home, 308);

  if (!authEnabled() || path.startsWith("/api/")) return NextResponse.next();

  const { response, user } = await updateSession(request);
  const callback = authCodeRedirect(request.nextUrl, !!user);
  if (callback) return NextResponse.redirect(callback);

  if (!user && !isPublicPath(path)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    // The whole address goes into next, so a /kages?id= deep link opens that Kage after sign-in.
    url.search = "";
    url.searchParams.set("next", path + request.nextUrl.search);
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  // Run on everything except static assets.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|woff2?)$).*)"],
};
