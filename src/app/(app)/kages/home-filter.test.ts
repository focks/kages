import { test } from "node:test";
import assert from "node:assert/strict";
import { filterOptions, filterPatch, filterValue } from "./home-filter.ts";

// The home screen has one filter control: All, Pinned, and a project only when
// the workspace has projects. These pin the mapping between that control and the
// URL query the library model reads, so old ?scope=/?repo= links keep their meaning.

test("without projects the filter offers only All and Pinned", () => {
  assert.deepEqual(filterOptions([]).map((o) => o.value), ["all", "pinned"]);
});

test("projects are listed after All and Pinned, sorted, de-duplicated", () => {
  const values = filterOptions(["ops", "finance", "ops"]).map((o) => o.value);
  assert.deepEqual(values, ["all", "pinned", "project:finance", "project:ops"]);
  assert.equal(filterOptions(["ops"])[2].label, "ops");
});

test("each choice maps to a query patch that clears the other choice", () => {
  assert.deepEqual(filterPatch("all"), { scope: "auto", repo: "", kind: "" });
  assert.deepEqual(filterPatch("pinned"), { scope: "pinned", repo: "", kind: "" });
  assert.deepEqual(filterPatch("project:ops"), { scope: "auto", repo: "ops", kind: "" });
});

test("an unknown or malformed value falls back to All", () => {
  assert.deepEqual(filterPatch("nonsense"), { scope: "auto", repo: "", kind: "" });
  assert.deepEqual(filterPatch("project:"), { scope: "auto", repo: "", kind: "" });
  assert.deepEqual(filterPatch("project:Bad Name"), { scope: "auto", repo: "", kind: "" });
});

test("the current query reads back as the control's value", () => {
  assert.equal(filterValue({ scope: "auto", repo: "" }), "all");
  assert.equal(filterValue({ scope: "mine", repo: "" }), "all");
  assert.equal(filterValue({ scope: "all", repo: "" }), "all");
  assert.equal(filterValue({ scope: "pinned", repo: "" }), "pinned");
  // A project wins over a scope: an old link with both still shows the project.
  assert.equal(filterValue({ scope: "pinned", repo: "ops" }), "project:ops");
});

test("value and patch round-trip", () => {
  for (const v of ["all", "pinned", "project:ops"]) assert.equal(filterValue(filterPatch(v)), v);
});

test("design systems are a choice once the workspace has one, and read back from ?kind=", () => {
  assert.deepEqual(filterOptions(["ops"], true).map((o) => o.value), ["all", "pinned", "kind:design-system", "project:ops"]);
  assert.deepEqual(filterPatch("kind:design-system"), { scope: "auto", repo: "", kind: "design-system" });
  assert.equal(filterValue({ scope: "auto", repo: "", kind: "design-system" }), "kind:design-system");
});
