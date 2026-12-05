// The Share control's decisions: which audience a Kage has, and which existing
// operations a chosen audience or gallery tick turns into. Pinned here so the
// lifecycle never leaks back into the UI and the gallery box can't widen access.
import { test } from "node:test";
import assert from "node:assert/strict";
import { LEVELS, currentLevel, levelPlan, galleryPlan, isLinkable, levelLabel } from "./share-model.ts";

const ok = { ok: true, errors: 0, warnings: 0 };
const bad = { ok: false, errors: 2, warnings: 0 };

test("the four levels, Private first, in the store's own visibility words", () => {
  assert.deepEqual(LEVELS.map((l) => l.value), ["private", "workspace", "link", "public"]);
  assert.equal(levelLabel("link"), "Anyone with the link");
});

test("a new (draft) Kage reads Private whatever visibility the store remembers", () => {
  assert.equal(currentLevel({ state: "draft", visibility: "private" }), "private");
  assert.equal(currentLevel({ state: "draft", visibility: "public" }), "private");
  for (const state of ["review", "deprecated", "archived"]) assert.equal(currentLevel({ state, visibility: "link" }), "private");
  assert.equal(currentLevel({ state: "published", visibility: "link" }), "link");
});

// Validation is the head's stored result (checked below before any write) plus
// publish_kage's own gate; validate_kage takes a document, not a name.
test("sharing a draft publishes it at the chosen level in one step", () => {
  const plan = levelPlan({ name: "k", state: "draft", visibility: "private", validation: ok }, "link");
  assert.deepEqual(plan, { steps: [{ op: "publish_kage", params: { name: "k", visibility: "link" } }] });
});

test("re-levelling a published Kage only changes visibility", () => {
  const plan = levelPlan({ name: "k", state: "published", visibility: "link", validation: ok }, "workspace");
  assert.deepEqual(plan, { steps: [{ op: "share_kage", params: { name: "k", visibility: "workspace" } }] });
});

test("Private on a published Kage unpublishes it; on a draft it is a no-op", () => {
  assert.deepEqual(levelPlan({ name: "k", state: "published", visibility: "public", validation: ok }, "private"), { steps: [{ op: "unpublish_kage", params: { name: "k" } }] });
  assert.deepEqual(levelPlan({ name: "k", state: "draft", visibility: "private", validation: ok }, "private"), { steps: [] });
});

test("choosing the level it already has does nothing", () => {
  assert.deepEqual(levelPlan({ name: "k", state: "published", visibility: "public", validation: ok }, "public"), { steps: [] });
});

test("an invalid draft is refused before any write, naming the error count", () => {
  const plan = levelPlan({ name: "k", state: "draft", visibility: "private", validation: bad }, "public");
  assert.deepEqual(plan.steps, []);
  assert.match(plan.blocked ?? "", /2 validation errors/);
  // An already-published Kage was valid when published; re-levelling stays allowed.
  assert.equal(levelPlan({ name: "k", state: "published", visibility: "link", validation: bad }, "public").blocked, undefined);
});

test("an archived Kage is never shared straight out of the archive", () => {
  // The store allows archived -> published, so without this one click would un-archive AND expose it.
  const plan = levelPlan({ name: "k", state: "archived", visibility: "private", validation: ok }, "public");
  assert.deepEqual(plan.steps, []);
  assert.match(plan.blocked ?? "", /Restore/);
});

test("the gallery box exists only at Public", () => {
  for (const level of ["private", "workspace", "link"] as const) {
    assert.equal(galleryPlan({ name: "k", level, version: 3 }, true), null);
    assert.equal(galleryPlan({ name: "k", level, version: 3 }, false), null);
  }
});

test("ticking lists and un-ticking unlists; neither touches visibility", () => {
  const on = galleryPlan({ name: "k", level: "public", version: 3 }, true)!;
  const off = galleryPlan({ name: "k", level: "public", version: 3 }, false)!;
  assert.deepEqual(on, { op: "publish_to_gallery", params: { name: "k", baseVersion: 3 } });
  assert.deepEqual(off, { op: "remove_from_gallery", params: { name: "k" } });
  for (const step of [on, off]) {
    assert.ok(!["share_kage", "publish_kage", "unpublish_kage"].includes(step.op));
    assert.equal("visibility" in step.params, false);
  }
});

test("only link and public hand out a link that works for the recipient", () => {
  assert.deepEqual(LEVELS.filter((l) => isLinkable(l.value)).map((l) => l.value), ["link", "public"]);
});
