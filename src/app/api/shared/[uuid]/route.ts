// Read for the /k/<uuid> link — deliberately OUTSIDE the per-workspace operation dispatcher, because a
// published link must resolve regardless of which user's workspace holds the Kage. The signed-in caller is
// passed along so an owner opens their private Kage at the same link. The lookup lives in shared-doc.ts so
// the markdown view of the same link applies the same rules.

import { readSharedDoc } from "@/server/shared-doc.ts";
import { resolveIdentity } from "@/server/identity.ts";
import { stageTimer } from "@/server/server-timing.ts";

export async function GET(req: Request, ctx: { params: Promise<{ uuid: string }> }) {
  const timer = stageTimer();
  const { uuid } = await ctx.params;
  const viewer = await resolveIdentity(req);
  timer.mark("auth");
  const r = await readSharedDoc(uuid, viewer);
  timer.mark("query");
  // An owner's private draft must never land in a shared cache keyed only on the URL, and a refusal is per viewer too.
  const headers = { "cache-control": "private, no-store", vary: "Cookie, Authorization", "server-timing": timer.header() };
  if (!r.ok) return Response.json({ error: { code: r.code, msg: r.msg } }, { status: r.status, headers });
  return Response.json(r.doc, { headers });
}
