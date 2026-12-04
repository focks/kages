// Old addresses of the app's pages. The Kages list has lived at /artifacts,
// /kages, /library and /studio; it is now the home page. Designs moved into
// Settings. All are permanent (308) so bookmarks and agent-printed links update,
// and Next carries the query string across, so /artifacts?id=x opens Kage x at /.
// Read by next.config.ts; tested in redirects.test.ts.

export interface AppRedirect { source: string; destination: string; permanent: boolean }

export const APP_REDIRECTS: AppRedirect[] = [
  ...["/artifacts", "/kages", "/library", "/studio"].map((source) => ({ source, destination: "/", permanent: true })),
  { source: "/designs", destination: "/settings#designs", permanent: true },
  // A Kage has one link. /k shows its owner the current draft, so the old owner-only preview is that link.
  { source: "/preview/:id", destination: "/k/:id", permanent: true },
];
