// A design system stored as a Kage, the way a Design System is an Artifact in Claude Artifacts: a document of
// kind "design-system" whose `designSystem` field is the design definition (#61's DesignDef) minus its id and
// name, which are the Kage's own `id` and `title`, so the two can never disagree. It has no blocks: it is not
// rendered by the block renderer but by the browsable design page. Everything here is pure.
import { resolveDesign, validateDesign, type DesignDef, type DesignSnapshot } from "../design.ts";
import { asSystem } from "./interop.ts";
import { resolveColors, themeModes } from "./tokens.ts";
import { over, rgbHex } from "./color.ts";
import type { Finding, KageDoc, ValidateResult } from "../types.ts";

export const DESIGN_SYSTEM_KIND = "design-system";

/** A design-system Kage document. `designSystem` holds the definition without id and name. */
export type DesignSystemDoc = KageDoc & { kind: typeof DESIGN_SYSTEM_KIND; designSystem: Omit<DesignDef, "id" | "name"> };

export const isDesignSystemDoc = (doc: unknown): doc is DesignSystemDoc =>
  !!doc && typeof doc === "object" && (doc as { kind?: unknown }).kind === DESIGN_SYSTEM_KIND;

/** The definition a design-system document describes (unvalidated: pass it to validateDesign). */
export function defOfDoc(doc: { id?: unknown; title?: unknown; designSystem?: unknown }): Record<string, unknown> {
  const body = doc.designSystem && typeof doc.designSystem === "object" && !Array.isArray(doc.designSystem) ? doc.designSystem as Record<string, unknown> : {};
  const { id: _i, name: _n, ...rest } = body;
  return { ...rest, id: doc.id, name: doc.title };
}

/** The document for a validated definition. `system` is the definition's base: a Kage dressed in this design
 *  renders on that system, so the design-system Kage says so too. */
export function docOfDef(def: DesignDef, over: Partial<KageDoc> = {}): DesignSystemDoc {
  const { id, name, ...designSystem } = def;
  return { kages: "1.0", ...over, kind: DESIGN_SYSTEM_KIND, id, title: name, system: def.base, root: "design", blocks: {}, designSystem } as DesignSystemDoc;
}

// The document fields a design-system Kage may carry. Everything a page has that would be rendered (state,
// data, compositions…) is refused rather than silently kept, and `design` makes no sense on a design.
const KEYS = new Set(["kind", "kages", "id", "title", "system", "root", "blocks", "designSystem", "resolved", "meta", "description"]);

export type DesignDocResult = { ok: true; doc: DesignSystemDoc; def: DesignDef; warnings: Finding[] } | { ok: false; errors: Finding[] };

/** Validate a design-system document with the design's own validation (validateDesign: tokens grammar, roles,
 *  fonts, README and section limits). Returns the normalized document: system = base, no blocks. */
export function checkDesignSystemDoc(doc: Record<string, unknown>): DesignDocResult {
  const errors: Finding[] = [];
  for (const k of Object.keys(doc)) if (!KEYS.has(k)) errors.push({ at: k, code: "design-system-field", msg: `a design-system Kage has no '${k}' field${k === "design" ? " (it is a design, not dressed in one)" : ""}` });
  if (doc.blocks !== undefined && (typeof doc.blocks !== "object" || doc.blocks === null || Object.keys(doc.blocks).length))
    errors.push({ at: "blocks", code: "design-system-blocks", msg: "a design-system Kage has no blocks; its content is designSystem" });
  if (!doc.designSystem || typeof doc.designSystem !== "object") errors.push({ at: "designSystem", code: "design-system-missing", msg: "designSystem is the design definition (base, tokens, roles, readme…)" });
  const checked = validateDesign(defOfDoc(doc));
  if (!checked.ok) for (const e of checked.errors) errors.push({ at: "designSystem", code: "invalid-design", msg: e });
  if (errors.length || !checked.ok) return { ok: false, errors };
  const keep = Object.fromEntries(["kages", "resolved", "meta", "description"].filter((k) => doc[k] !== undefined).map((k) => [k, doc[k]]));
  const warnings = (checked.issues ?? []).map((i) => ({ at: `designSystem.${i.path}`, code: i.reason, msg: i.detail }));
  return { ok: true, doc: docOfDef(checked.design, keep as Partial<KageDoc>), def: checked.design, warnings };
}

/** The design's cover colours, as the Overview cover on its page shows them: the brand's own `brand-*` tokens
 *  (its logo colours, by the Artifacts convention) in the light theme, then the role colours, de-duplicated. */
const COVER_ROLES = ["paper", "surface", "ink", "accent", "accent-soft", "wire", "success", "danger"] as const;
export function coverBlocks(def: DesignDef, snap: DesignSnapshot = resolveDesign(def)): Array<{ label: string; color: string }> {
  const { tokens } = asSystem(def);
  const light = resolveColors(tokens)[themeModes(tokens).light] ?? {};
  const brand = tokens.color.tokens.filter((t) => /^brand[-_.]/i.test(t.name) && light[t.name]).slice(0, 4)
    .map((t) => ({ label: t.name, color: rgbHex(over(light[t.name], [255, 255, 255])) }));
  const roles = COVER_ROLES.map((r) => ({ label: def.roles?.[r] ?? r, color: snap.light[r] }));
  const seen = new Set<string>();
  return [...brand, ...roles].filter((b) => (seen.has(b.color) ? false : (seen.add(b.color), true))).slice(0, 12);
}

/** What a card shows of a design system without loading it: its first four cover colours (light), its dark page
 *  colours (paper, surface, ink, accent) and the fonts it sets (none = the base system's own). Tokens only. */
export interface DesignCover { light: string[]; dark: string[]; fonts: { body?: string; display?: string; mono?: string } }
export function coverOf(def: DesignDef): DesignCover {
  const s = resolveDesign(def);
  return { light: coverBlocks(def, s).slice(0, 4).map((b) => b.color), dark: [s.dark.paper, s.dark.surface, s.dark.ink, s.dark.accent], fonts: { ...s.fonts } };
}

/** A design-system document's validation in the shape every validator reports (validateDocument dispatches here, so
 *  validate_kage, CLI validate, dry runs and the store agree). */
export function validateDesignSystemDoc(doc: unknown): ValidateResult {
  const c = checkDesignSystemDoc(doc as Record<string, unknown>);
  const system = c.ok ? c.doc.system : String((doc as { system?: unknown })?.system ?? "");
  return c.ok ? { ok: true, errors: [], warnings: c.warnings, system } : { ok: false, errors: c.errors, warnings: [], system };
}
