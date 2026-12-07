// Review round 2 of "design systems are Kages" (fleet review2/REVIEW.md). F1: agent context and patch advice
// judge a stored design-system Kage as a design, not as blocks, and never tell the agent to add blocks or a brief
// (which this kind forbids). F2: a design system's shared link takes whole-Kage guest feedback that reaches the
// owner's discussion.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Store } from "../store/store.ts";
import { dispatch, type OpContext } from "./operations.ts";
import { review, lint, advise } from "../engine/advice.ts";
import { submitGuestFeedback, type FeedbackDeps } from "../server/guest-feedback.ts";

const data = (r: unknown) => { const x = r as { ok: boolean; data: any; error?: { msg: string } }; assert.ok(x.ok, x.error?.msg); return x.data; };

function ctx(): OpContext {
  const store = new Store();
  store.grant("agent:t", "kages", ["read", "write", "publish", "admin"]);
  return { store, author: { principal: "agent:t" } };
}
// Page-only repair instructions: blocks, a root, a brief or a mode. None applies to a design system.
const PAGE_ONLY = /missing-root|set_kage_brief|NO_MODE|add (a )?block|no blocks|root block/i;

test("F1: get_context on a stored design system reports its real validation and no page-only directives", () => {
  const c = ctx();
  data(dispatch(c, "set_design", { definition: { id: "brand", name: "Brand", base: "core" } }));
  const r = data(dispatch(c, "get_context", { kage: "brand" }));
  assert.equal(r.kage.validation.errors, 0, JSON.stringify(r.kage.validation));
  assert.ok(!r.directives.some((d: { code: string }) => d.code === "VALIDATION_ERRORS" || d.code === "NO_MODE"), JSON.stringify(r.directives));
  assert.doesNotMatch(r.text, PAGE_ONLY);
});

test("F1: validate_patch and patch_kage advice on a design system carry no block or brief repairs", () => {
  const c = ctx();
  data(dispatch(c, "set_design", { definition: { id: "brand", name: "Brand", base: "core" } }));
  const ops = [{ op: "replace", path: "/title", value: "Brand two" }];
  const dry = data(dispatch(c, "validate_patch", { name: "brand", ops }));
  assert.equal(dry.ok, true);
  assert.equal(dry.validation.ok, true);
  assert.doesNotMatch(JSON.stringify(dry.advice), PAGE_ONLY);
  const real = data(dispatch(c, "patch_kage", { name: "brand", ops }));
  assert.doesNotMatch(JSON.stringify(real.advice ?? []), PAGE_ONLY);
});

test("F1: the engine's review/advise/lint judge a design-system document as a design (oracle path untouched)", () => {
  const c = ctx();
  data(dispatch(c, "set_design", { definition: { id: "brand", name: "Brand", base: "core" } }));
  const doc = c.store.head("brand")!.doc;
  const r = review(doc);
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  assert.deepEqual(r.advice, []);
  assert.deepEqual(lint(doc), []);
  assert.deepEqual(advise(doc, r), []);
  // A broken one still fails, with the design's own errors.
  const bad = review({ ...doc, designSystem: { base: "nope" } } as never);
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.some((e) => e.code === "invalid-design"));
});

test("F2: feedback from a design system's shared link reaches the owner's discussion", async () => {
  const c = ctx();
  data(dispatch(c, "set_design", { definition: { id: "brand", name: "Brand", base: "core" } }));
  data(dispatch(c, "publish_kage", { name: "brand", visibility: "link" }));
  const uuid = c.store.head("brand")!.uuid;
  const deps: FeedbackDeps = { findWorkspace: async () => "w", mutate: async (_w, apply) => apply(c.store).result };
  const r = await submitGuestFeedback(deps, uuid, JSON.stringify({ name: "Rumi", text: "The amber accent fails on white." }));
  assert.equal(r.status, 201, JSON.stringify(r.body));
  const owner = data(dispatch(c, "list_comments", { kage: "brand" }));
  assert.ok(owner.some((x: { text: string }) => x.text.includes("amber accent")));
  // The design-system view offers the same "Give feedback" control as any shared Kage.
  const page = readFileSync(new URL("../app/k/[id]/page.tsx", import.meta.url), "utf8");
  const view = page.slice(page.indexOf("function DesignSystemView"));
  assert.match(view, /<ShareFeedback\b/);
});
