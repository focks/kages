// The browsable design-system page's pure parts: the Kages it renders (brand book, component specimens), the cover
// and the rows behind the colour, type and scale tabs. The page itself is layout over these.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { brandBookDoc, componentsDoc, coverOf, colourRows, typeRows, scaleRows, pxOf } from "./design-page-model.ts";
import { importDesign } from "../../../engine/design-system/interop.ts";
import { resolveDesign, type DesignDef } from "../../../engine/design.ts";
import { validate } from "../../../engine/validate.ts";

const dir = new URL("../../../engine/design-system/__fixtures__/aalo/", import.meta.url);
const text = (f: string) => readFileSync(new URL(f, dir), "utf8");
const aalo = (): DesignDef => { const r = importDesign({ files: { "tokens.json": text("tokens.json"), "README.md": text("README.md"), "pages.md": text("pages.md") } }); assert.ok(r.ok); return r.definition; };

test("the component specimen and brand book Kages are valid in every base system", () => {
  for (const base of ["core", "ledger", "atelier"] as const) {
    const c = validate(componentsDoc(base));
    assert.deepEqual(c.errors, [], base);
    const types = new Set(Object.values(componentsDoc(base).blocks).map((b) => b.type));
    for (const t of ["section", "text", "stat", "table", "alert", "button", "bar-chart", "card"]) assert.ok(types.has(t), `${base} specimen has ${t}`);
    const b = validate(brandBookDoc(base, "# Brand\n\nUse `ink`.", [{ name: "pages", markdown: "# Pages" }]));
    assert.deepEqual(b.errors, [], base);
  }
});

test("the cover is built from token values only: flat colour blocks, the name, no gradients", () => {
  const def = aalo();
  const cover = coverOf(def, resolveDesign(def));
  assert.equal(cover.name, "Aalo");
  assert.ok(cover.blocks.length >= 6 && cover.blocks.length <= 12);
  for (const b of cover.blocks) assert.match(b.color, /^#[0-9a-f]{6}$/);
  assert.ok(cover.blocks.some((b) => b.label === "brand-amber"));
  assert.ok(!JSON.stringify(cover).includes("gradient"));
});

test("colour rows carry each theme's value, the usage note and contrast against the page", () => {
  const rows = colourRows(aalo());
  const light = rows.find((r) => r.theme === "light")!, dark = rows.find((r) => r.theme === "dark")!;
  const fg = light.tokens.find((t) => t.name === "color-fg-primary")!;
  assert.equal(fg.css, "#1b2233");
  assert.ok(fg.onPaper > 10);
  assert.match(fg.usage ?? "", /.+/);
  assert.notEqual(dark.tokens.find((t) => t.name === "color-bg-primary")!.css, light.tokens.find((t) => t.name === "color-bg-primary")!.css);
});

test("type rows become safe inline styles; scales become pixel sizes", () => {
  const t = typeRows(aalo());
  const title = t.find((r) => r.name === "title-page")!;
  assert.equal(title.style.fontSize, "26px");
  assert.match(String(title.style.fontFamily), /^Lexend, Inter/);
  assert.equal(title.sample, "Class 6 - Fractions");
  const s = scaleRows(aalo());
  assert.equal(s.spacing.find((r) => r.name === "space-4")!.px, 16);
  assert.equal(s.radius.find((r) => r.name === "radius-full")!.px, 9999);
  assert.equal(pxOf("1.5rem"), 24);
  assert.equal(pxOf("nonsense"), null);
});
