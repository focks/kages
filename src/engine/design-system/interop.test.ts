// Interop with Claude Artifacts' Design System format: import a README + tokens.json (or a DTCG map) into a
// design, export one back, and lose nothing on the way round.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { importDesign, exportDesign, fromDtcg, GENERATED_MARK } from "./interop.ts";
import { validateDesign } from "../design.ts";
import aaloTokens from "./__fixtures__/aalo/tokens.json" with { type: "json" };

const dir = new URL("./__fixtures__/aalo/", import.meta.url);
const text = (f: string) => readFileSync(new URL(f, dir), "utf8");
const aaloFiles = () => ({ "tokens.json": text("tokens.json"), "README.md": text("README.md"), "pages.md": text("pages.md"), "adoption.md": text("adoption.md") });
const strip = <T extends { lastChange?: unknown }>(d: T) => { const { lastChange: _l, ...rest } = d; return rest; };

test("the Aalo design system imports whole: README, both extra sections, every token, guessed roles reported", () => {
  const r = importDesign({ files: aaloFiles() });
  assert.ok(r.ok, r.ok ? "" : r.error);
  const d = r.definition;
  assert.equal(d.id, "aalo");
  assert.equal(d.name, "Aalo");
  assert.equal(d.readme, text("README.md"));
  assert.deepEqual(d.sections?.map((s) => s.name), ["adoption", "pages"]);
  assert.equal(d.tokens?.color.tokens.length, 60);
  assert.deepEqual(d.tokens?.meta, aaloTokens.meta);
  assert.ok(validateDesign(d).ok);
  assert.equal(d.roles?.ink, "color-fg-primary");
  assert.ok(r.notes.some((n) => /roles/.test(n)), "the importer says which roles it guessed");
  assert.deepEqual(r.dropped, [], "nothing in the Aalo tokens is unplaceable");
});

test("export writes README.md + tokens.json (+ sections) in the Artifacts format, and re-import is identical", () => {
  const first = importDesign({ files: aaloFiles() });
  assert.ok(first.ok);
  const files = exportDesign(first.definition);
  assert.deepEqual(Object.keys(files).sort(), ["README.md", "adoption.md", "pages.md", "tokens.json"]);
  const exported = JSON.parse(files["tokens.json"]);
  // The Artifacts grammar exactly: every original family and token, values as written; Kages' roles ride in meta.
  const { meta: m1, ...rest1 } = exported, { meta: m0, ...rest0 } = aaloTokens as Record<string, unknown>;
  assert.deepEqual(rest1, rest0);
  assert.deepEqual({ ...m1, kages: undefined }, { ...(m0 as object), kages: undefined });
  assert.equal(m1.kages.roles.ink, "color-fg-primary");
  assert.ok(files["README.md"].startsWith(text("README.md")));
  assert.ok(files["README.md"].includes(GENERATED_MARK), "the generated 'Consuming this system' section is marked");
  assert.match(files["README.md"], /## Consuming this system/);
  const again = importDesign({ files });
  assert.ok(again.ok);
  assert.deepEqual(strip(again.definition), strip(first.definition));
  assert.deepEqual(exportDesign(again.definition), files);
});

test("a hand-corrected role survives export and re-import", () => {
  const r = importDesign({ files: aaloFiles(), roles: { ink: "brand-ink" } });
  assert.ok(r.ok);
  assert.equal(r.definition.roles?.ink, "brand-ink");
  const back = importDesign({ files: exportDesign(r.definition) });
  assert.ok(back.ok && back.definition.roles?.ink === "brand-ink");
});

test("a DTCG/W3C map is converted to lists with a note; values it cannot place are listed, never invented", () => {
  const dtcg = {
    color: {
      $type: "color",
      bg: { $value: "#ffffff", $description: "Page ground" },
      ink: { $value: "#111111", $description: "Body text" },
      link: { $value: "{color.ink}" },
      odd: { $value: { colorSpace: "srgb", components: [1, 0, 0] } },
    },
    space: { $type: "dimension", sm: { $value: "4px" }, md: { $value: { value: 8, unit: "px" } } },
    radius: { $type: "dimension", card: { $value: "12px" } },
    font: { body: { $type: "fontFamily", $value: ["Inter", "sans-serif"] } },
    shadow: { pop: { $type: "shadow", $value: { offsetX: "0px", offsetY: "4px", blur: "12px", spread: "0px", color: "#00000033" } } },
    motion: { quick: { $type: "duration", $value: "120ms" } },
    gradient: { hero: { $type: "gradient", $value: [] } },
  };
  const c = fromDtcg(dtcg);
  assert.deepEqual(c.tokens.color.tokens.map((t: { name: string }) => t.name), ["color-bg", "color-ink", "color-link", "color-odd"]);
  assert.equal(c.tokens.color.tokens[2].value, "{color-ink}");
  assert.equal(c.tokens.color.tokens[0].usage, "Page ground");
  assert.equal(c.tokens.color.tokens[3].value, "#ff0000");
  assert.deepEqual(c.tokens.spacing.tokens.map((t: { value: string }) => t.value), ["4px", "8px"]);
  assert.equal(c.tokens.radius.tokens[0].name, "radius-card");
  assert.equal(c.tokens.type.families["font-body"], "Inter, sans-serif");
  assert.equal(c.tokens.shadow.tokens[0].value, "0px 4px 12px 0px #00000033");
  assert.ok(c.unplaced.some((u) => u.path === "gradient.hero"));
  const r = importDesign({ files: { "tokens.json": JSON.stringify(dtcg) }, id: "dtcg-brand" });
  assert.ok(r.ok);
  assert.ok(r.notes.some((n) => /DTCG/.test(n)));
  assert.ok(r.dropped.some((d) => d.includes("gradient.hero")));
  assert.equal(r.definition.id, "dtcg-brand");
});

test("bad input is refused with a reason: no tokens.json, not JSON, an unusable id", () => {
  assert.equal(importDesign({ files: { "README.md": "# x" } }).ok, false);
  assert.equal(importDesign({ files: { "tokens.json": "{nope" } }).ok, false);
  assert.equal(importDesign({ files: { "tokens.json": JSON.stringify({ name: "!!!" }) } }).ok, false);
  const r = importDesign({ files: { "tokens.json": JSON.stringify({ name: "Ok Brand" }) } });
  assert.ok(r.ok && r.definition.id === "ok-brand");
});
