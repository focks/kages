// Which workspace a REST or MCP request acts in. By default the caller's own; the workspace switcher (and an
// agent that wants a workspace it was invited into) names another with the `X-Kages-Workspace` header. That
// needs a live membership, looked up on this request, and a viewer may only read and comment there. Kept apart
// from identity.ts because that module loads next/headers, which `node --test` cannot.

import type { OpResult } from "../adapters/operations.ts";
import type { Provenance } from "../store/types.ts";
import { actAs } from "./members.ts";

export const WORKSPACE_HEADER = "x-kages-workspace";

type Acting = { ok: true; workspace: string; author: Provenance };

/** The acting identity, or the error the route returns. Not a member reads exactly like a missing Kage (404),
 *  so the header cannot probe which workspaces exist; a membership lookup failure is a 503, never a fallback
 *  to the caller's own workspace (that would quietly write into the wrong place). */
export async function actingFor(
  identity: { author: Provenance; workspace: string; email?: string },
  req: { headers: { get(name: string): string | null } },
  op: string,
  params: Record<string, unknown>,
): Promise<Acting | Extract<OpResult, { ok: false }>> {
  const requested = req.headers.get(WORKSPACE_HEADER)?.trim() || null;
  let acting;
  try { acting = await actAs(identity, requested); }
  catch (e) {
    console.error("membership lookup failed:", e);
    return { ok: false, error: { code: "unavailable", msg: "workspace membership is unavailable; please retry" } };
  }
  if (!acting) return { ok: false, error: { code: "not_found", msg: "no such workspace" } };
  if (!acting.mayRun(op, params)) return { ok: false, error: { code: "forbidden", msg: "viewers can read and comment in this workspace, nothing else" } };
  return { ok: true, workspace: acting.workspace, author: acting.author };
}
