// The one place a share link (/k/<uuid>) is turned into a document, so the JSON route and the markdown route
// cannot disagree about who may read what. Errors are a status plus the same body shape.
//
// Two readers, one link: anyone gets the published link/public head; a signed-in viewer additionally gets
// whatever their own workspace lets them read (the draft /preview used to show). The viewer's workspace comes
// from the verified session, never the request, so this never reaches into anyone else's workspace.
import type { KageDoc } from "../engine/types.ts";
import { getPublicShare, sharesEnabled } from "./public-shares.ts";
import { getReadStore, getStore } from "./store-instance.ts";
import type { Provenance } from "../store/types.ts";

// identity.ts and run-op.ts pull in next/headers, which node --test cannot load; this mirrors its ANON_PRINCIPAL and Identity.
const ANON_PRINCIPAL = "anon";
type Viewer = { author: Provenance; workspace: string };

export type SharedDoc = { ok: true; doc: KageDoc } | { ok: false; status: number; code: string; msg: string };
const notFound: SharedDoc = { ok: false, status: 404, code: "not_found", msg: "no such shared Kage" };

/** The document /k/<uuid> serves. Pass `viewer` (the resolved session) only from a route that refuses shared
 *  caching: the owner's draft must not be stored under the bare URL. Without it, only published heads resolve. */
export async function readSharedDoc(uuid: string, viewer?: Viewer): Promise<SharedDoc> {
  if (viewer && viewer.author.principal !== ANON_PRINCIPAL) {
    // What get_kage (the read /preview ran) does for a uuid: the caller's own workspace, that one Kage's latest
    // head, and the store's authorizeRead gate. A miss falls through to the public read, never to another workspace.
    try {
      const store = await getReadStore(viewer.workspace, "get_kage", { uuid });
      const name = store.nameByUuid(uuid);
      const own = name ? store.authorizeRead(name, viewer.author) : undefined;
      if (own?.ok) return { ok: true, doc: own.record.doc };
    } catch {
      // A visitor's own workspace failing to load must not hide a published Kage from them: fall through.
    }
  }
  if (sharesEnabled()) {
    try {
      const doc = await getPublicShare(uuid);
      return doc ? { ok: true, doc } : notFound;
    } catch {
      return { ok: false, status: 503, code: "unavailable", msg: "share storage unavailable" };
    }
  }
  // Locally it falls back to the single "acme" store, gated to an anonymous principal so only
  // published link/public Kages resolve. A refusal reads as a missing Kage, so the link reveals nothing.
  const store = await getStore("acme");
  const name = store.nameByUuid(uuid);
  if (!name) return notFound;
  const r = store.authorizeRead(name, { principal: ANON_PRINCIPAL });
  return r.ok ? { ok: true, doc: r.record.doc } : notFound;
}
