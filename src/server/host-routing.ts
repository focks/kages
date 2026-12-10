// Kages lives on one origin, getkages.com. These are the routing decisions the edge middleware makes,
// kept free of next/* imports so node --test can check them.

// The retired dashboard subdomain. Old links, installed CLIs and plugin configs still point here.
const LEGACY_APP = /^app\.getkages\.com$/;
const CANONICAL = "getkages.com";

/** The apex URL a request to app.getkages.com should go to (path and query kept), or null for any other host.
 *  Caveat: fetch drops Authorization on a cross-origin redirect, so a bearer-token client still on the old host
 *  arrives anonymous; the CLI rewrites a stored app.* origin itself (src/cli/config.ts). */
export function legacyHostRedirect(host: string, url: URL): string | null {
  if (!LEGACY_APP.test(host)) return null;
  const next = new URL(url);
  next.protocol = "https:";
  // URL's host setter keeps the old port when the new value names none, and the edge may see one.
  next.hostname = CANONICAL;
  next.port = "";
  return next.toString();
}

/** The signed-in home. `/` is the landing page for everyone; the Kages list lives here. */
export const DASHBOARD = "/kages";
export const AUTH_CALLBACK_PATH = "/auth/callback";
export const AUTH_RETURN_COOKIE = "kages-auth-return";

/** A local path a redirect may follow (same rule as web-safety's safeNext, without needing an origin). */
const localPath = (p: string | null): p is string => !!p && p.startsWith("/") && !p.startsWith("//") && !/[\\\u0000-\u001f]/.test(p);

/** Where the OAuth callback sends a fresh session when the sign-in named no destination. */
export function callbackNext(params: URLSearchParams, browserReturn?: string): string {
  const next = params.get("next");
  if (localPath(next)) return next;
  return browserReturn && localPath(browserReturn) ? browserReturn : DASHBOARD;
}

/** The callback URL for an OAuth `code` that landed on the wrong path, or null. Supabase falls back to its Site
 *  URL (the bare origin) when the requested redirect is not on its allow-list, and appends `?code=`; nothing at `/`
 *  exchanges it, so the visitor stays signed out. The PKCE verifier cookie is on this origin, so forwarding the code
 *  to /auth/callback completes the sign-in. /api is skipped: a `code` there is an API parameter, not OAuth. */
export function authCodeRedirect(url: URL, signedIn: boolean): string | null {
  const code = url.searchParams.get("code");
  if (!code || signedIn || /^\/(auth|api)(\/|$)/.test(url.pathname)) return null;
  const next = url.searchParams.get("next");
  const to = new URL(AUTH_CALLBACK_PATH, url);
  to.searchParams.set("code", code);
  // A fabricated default would override the return path saved before OAuth.
  if (localPath(next)) to.searchParams.set("next", next);
  return to.toString();
}

/** Before the split, the Kages list was `/` and opened a Kage with `/?id=`. Those links now belong to /kages. */
export function homeRedirect(url: URL): string | null {
  if (url.pathname !== "/" || !url.searchParams.has("id")) return null;
  const to = new URL(url);
  to.pathname = DASHBOARD;
  return to.toString();
}
