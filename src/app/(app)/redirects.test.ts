import { test } from "node:test";
import assert from "node:assert/strict";
import { APP_REDIRECTS } from "./redirects.ts";

// The app has one home. Every old address of the Kages list, and the old
// Designs page, must land permanently (308) on its new place instead of 404ing.
// Next carries the query string across a redirect, so ?id= deep links survive;
// the browser check in EVIDENCE.md shows that end to end.

const target = (source: string) => APP_REDIRECTS.find((r) => r.source === source);

// Next's own matcher for a plain source: exact path, query carried across.
function follow(href: string): string | null {
  const u = new URL(href, "https://getkages.com");
  const r = target(u.pathname);
  return r ? r.destination + u.search : null;
}

test("every old Kages list path 308s to the dashboard at /kages", () => {
  for (const path of ["/artifacts", "/library", "/studio"]) {
    const r = target(path);
    assert.ok(r, `${path} has a redirect`);
    assert.equal(r.destination, "/kages");
    assert.equal(r.permanent, true, `${path} is permanent (308)`);
  }
});

test("/artifacts?id=a lands on /kages?id=a, and /kages itself is not redirected", () => {
  assert.equal(follow("/artifacts?id=a"), "/kages?id=a");
  assert.equal(target("/kages"), undefined);
});

test("the landing page's old internal address 308s to /", () => {
  assert.equal(follow("/landing"), "/");
});

test("/designs 308s to the list filtered to design systems (they are Kages now)", () => {
  const r = target("/designs");
  assert.ok(r);
  assert.equal(r.destination, "/kages?kind=design-system");
  assert.equal(r.permanent, true);
});

test("no redirect points at a path that is itself redirected", () => {
  const sources = new Set(APP_REDIRECTS.map((r) => r.source));
  for (const r of APP_REDIRECTS) assert.ok(!sources.has(r.destination.split("#")[0]), `${r.source} -> ${r.destination} chains`);
});
