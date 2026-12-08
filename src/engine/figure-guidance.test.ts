// Catalog-only clients (MCP get_catalog, shipped systems/*.md) must teach the
// same figure default as the kages-visuals skill: an authored boundary-diagram,
// with the auto-layout diagram kept for explore. The text is an authoring
// override, so this pins the catalog every system actually returns.
import { test } from "node:test";
import assert from "node:assert/strict";
import { catalog } from "./catalog.ts";

const useLine = (text: string, role: string) => {
  const lines = text.split("\n");
  const at = lines.findIndex((line) => line.startsWith(`- ${role} → `));
  assert.ok(at >= 0, `${role} is in the catalog`);
  return lines[at + 2] ?? "";
};

test("every system's catalog makes boundary-diagram the default figure and diagram explore-only", () => {
  for (const system of ["core", "ledger", "atelier"]) {
    const text = catalog(system);
    const boundary = useLine(text, "boundary-diagram"), diagram = useLine(text, "diagram");
    assert.match(boundary, /^ {2}use: The default figure/, system);
    assert.doesNotMatch(boundary, /use diagram for auto layout/, system);
    assert.match(diagram, /^ {2}use: Explore-only/, system);
    assert.match(diagram, /avoid: The default figure/, system);
  }
});
