// Read for the /k/<uuid> link — deliberately OUTSIDE the per-workspace operation dispatcher, because a
// published link must resolve regardless of which user's workspace holds the Kage. The signed-in caller is
// passed along so an owner opens their private Kage at the same link. The lookup lives in shared-doc.ts so
// the markdown view of the same link applies the same rules.

import { readSharedDoc } from "@/server/shared-doc.ts";
import { resolveIdentity } from "@/server/identity.ts";

export async function GET(req: Request, ctx: { params: Promise<{ uuid: string }> }) {
  const { uuid } = await ctx.params;
  const r = await readSharedDoc(uuid, await resolveIdentity(req));
  if (!r.ok) return Response.json({ error: { code: r.code, msg: r.msg } }, { status: r.status });
  // An owner's private draft must never land in a shared cache keyed only on the URL.
  return Response.json(r.doc, { headers: { "cache-control": "private, no-store", vary: "Cookie, Authorization" } });
}
