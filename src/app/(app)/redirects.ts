// Old addresses of the app's pages. The Kages list has lived at /artifacts,
// /library and /studio, and briefly at /; it is now /kages (/?id= is moved by
// the middleware, since / itself is the landing page). Designs became
// design-system Kages. All are permanent (308) so bookmarks and agent-printed links update,
// and Next carries the query string across, so /artifacts?id=x opens Kage x at /kages.
// Read by next.config.ts; tested in redirects.test.ts.

export interface AppRedirect { source: string; destination: string; permanent: boolean }

export const APP_REDIRECTS: AppRedirect[] = [
  ...["/artifacts", "/library", "/studio"].map((source) => ({ source, destination: "/kages", permanent: true })),
  // The landing page's old internal address (the root was rewritten to it). Kept public in public-path.ts so a
  // signed-out visitor reaches this redirect instead of the login gate.
  { source: "/landing", destination: "/", permanent: true },
  // Design systems are Kages, listed with the rest; /designs/:id resolves to the system's /k/<uuid> link.
  { source: "/designs", destination: "/kages?kind=design-system", permanent: true },
  // A Kage has one link. /k shows its owner the current draft, so the old owner-only preview is that link.
  { source: "/preview/:id", destination: "/k/:id", permanent: true },
];
