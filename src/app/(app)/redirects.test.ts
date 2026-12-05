import { test } from "node:test";
import assert from "node:assert/strict";
import { APP_REDIRECTS } from "./redirects.ts";

// The app has one home. Every old address of the Kages list, and the old
// Designs page, must land permanently (308) on its new place instead of 404ing.
// Next carries the query string across a redirect, so ?id= deep links survive;
// the browser check in EVIDENCE.md shows that end to end.

const target = (source: string) => APP_REDIRECTS.find((r) => r.source === source);

test("every old Kages list path 308s to the home page", () => {
  for (const path of ["/artifacts", "/kages", "/library", "/studio"]) {
    const r = target(path);
    assert.ok(r, `${path} has a redirect`);
    assert.equal(r.destination, "/");
    assert.equal(r.permanent, true, `${path} is permanent (308)`);
  }
});

test("/designs 308s to the Designs section of Settings", () => {
  const r = target("/designs");
  assert.ok(r);
  assert.equal(r.destination, "/settings#designs");
  assert.equal(r.permanent, true);
});

test("no redirect points at a path that is itself redirected", () => {
  const sources = new Set(APP_REDIRECTS.map((r) => r.source));
  for (const r of APP_REDIRECTS) assert.ok(!sources.has(r.destination.split("#")[0]), `${r.source} -> ${r.destination} chains`);
});
