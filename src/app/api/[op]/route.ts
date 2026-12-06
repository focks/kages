// Next.js REST adapter route. Resolves WHO the request is and WHICH workspace it
// acts in (resolveIdentity), parses params from the request, then runs the op
// through executeOp — the one server-side executor shared with the MCP route. It
// enforces the anon-write guard and applies writes under optimistic concurrency
// (public /k/ links resolve from the committed version log, no registry to
// reconcile). The route only parses the request and
// maps the OpResult to an HTTP status. A no-op without Supabase env, so local/dev
// is unchanged.

import { asParams, isWriteOp, queryParams } from "@/adapters/operations.ts";
import { httpStatus, tooLargeResponse } from "@/adapters/rest.ts";
import { readJsonCapped } from "@/server/body-limit.ts";
import { executeOp } from "@/server/run-op.ts";
import { resolveIdentity } from "@/server/identity.ts";
import { crossSiteWrite } from "@/server/web-safety.ts";
import { stageTimer } from "@/server/server-timing.ts";
import { actingFor } from "@/server/acting.ts";

async function handle(req: Request, ctx: { params: Promise<{ op: string }> }) {
  const timer = stageTimer();
  const { op } = await ctx.params;
  // A cookie rides along on a cross-site form post, so a write must come from this app's own pages (or carry a bearer token).
  if (crossSiteWrite(req)) return Response.json({ error: { code: "forbidden", msg: "cross-site requests cannot change anything" } }, { status: 403 });
  const identity = await resolveIdentity(req);
  timer.mark("auth");

  const method = req.method.toUpperCase();
  const body = method === "POST" ? await readJsonCapped(req) : undefined;
  if (body?.tooLarge) return tooLargeResponse();
  // A safe method must never mutate, regardless of auth.
  const params = body ? asParams(body.value) : queryParams(op, new URL(req.url).searchParams);
  if (method !== "POST" && isWriteOp(op, params))
    return Response.json({ error: { code: "method_not_allowed", msg: `${op} is a write; use POST` } }, { status: 405, headers: { Allow: "POST" } });

  // The workspace switcher asks for another workspace with a header; membership is checked now, every request.
  const acting = await actingFor(identity, req, op, params);
  if (!acting.ok) return Response.json({ error: acting.error }, { status: httpStatus(acting.error.code) });
  timer.mark("parse");
  const r = await executeOp(acting.workspace, acting.author, op, params, "rest", new URL(req.url).origin, identity.email);
  timer.mark("query");
  const headers = { "server-timing": timer.header() };
  if (r.ok) return Response.json(r.data, { status: 200, headers });
  return Response.json({ error: r.error }, { status: httpStatus(r.error.code), headers });
}

export const POST = handle;
export const GET = handle;
