// Kages lives on one origin, getkages.com. These are the two host decisions the edge middleware makes,
// kept free of next/* imports so node --test can check them.

// The apex (www too, which Vercel normally redirects first). Anchored: a look-alike host must not match.
const APEX = /^(www\.)?getkages\.com$/;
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

/** The apex root is the landing page for signed-out visitors and the dashboard for signed-in users. */
export function showsLanding(host: string, path: string, signedIn: boolean): boolean {
  return path === "/" && !signedIn && APEX.test(host);
}
