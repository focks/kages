// The workspace design operations: the palette-era four (list/get/set/delete) and the design-system ones
// (get_design_card, import_design, export_design), plus the design section get_context carries. Kept out of
// operations.ts so the op table stays readable; spread into it in the same place the four always were, so the
// generated adapters list them in the same order.
//
// The store gates every read and write (members read, admins write). Brand books are loaded by persistence only
// for the reads that show them (store-instance designBookIds), so these ops never ask for one themselves.
import { FONTS, designContrast, designCss, paletteFromBrand, resolveDesign, type DesignDef } from "../engine/design.ts";
import { importDesign, exportDesign } from "../engine/design-system/interop.ts";
import { compactCard, contrastReport, designCard } from "../engine/design-system/report.ts";
import { allTokens, type TokenIssue } from "../engine/design-system/tokens.ts";
import type { OpContext, OpResult, OpSpec } from "./operations.ts";

type Params = Record<string, any>;
const ok = (data: unknown): OpResult => ({ ok: true, data });
const fail = (code: string, msg: string): OpResult => ({ ok: false, error: { code, msg } });
const cres = <T,>(r: { ok: true; value: T } | { ok: false; error: { code: string; msg: string } }): OpResult => (r.ok ? ok(r.value) : fail(r.error.code, r.error.msg));

type Row = { id: string; def: DesignDef; revision: number; default?: boolean; updatedAt: string; updatedBy: string; kage?: string };
/** A list row. `system` summarises a design system from its record alone (lists never load brand books). */
export const designRow = (r: Row) => {
  const snap = resolveDesign(r.def);
  const pick = (p: Record<string, string>) => [p.paper, p.surface, p.ink, p.accent];
  const t = r.def.tokens;
  const count = t ? allTokens(t).length : 0;
  const source = t?.meta && typeof t.meta.source === "string" ? t.meta.source : undefined;
  return {
    id: r.id, name: r.def.name, ...(r.def.description ? { description: r.def.description } : {}), base: r.def.base, revision: r.revision, default: !!r.default, updatedAt: r.updatedAt, updatedBy: r.updatedBy, kage: r.kage ?? null,
    swatch: { light: pick(snap.light), dark: pick(snap.dark) }, fonts: snap.fonts,
    ...(t ? { system: { tokens: count, themes: t.color.themes.map((x) => x.id), ...(source ? { source } : {}) } } : {}),
  };
};

/** The design-system Kage a write produced, so an agent can link it (/k/<uuid>) and tell the user. */
const kageOf = (v: { name: string; uuid: string; v: number; visibility: string }) => ({ name: v.name, uuid: v.uuid, version: v.v, visibility: v.visibility, path: `/k/${v.uuid}` });
const DEPRECATED = "Deprecated: a design system is a Kage of kind design-system now (list_kages kind:design-system, get_kage, patch_kage); this wrapper stays for old clients. ";

/** The share id of a design's Kage (its /k/<uuid> page), or null for a design not yet migrated. */
const uuidOf = (c: OpContext, r: Row) => (r.kage && c.store.head(r.kage)?.uuid) || null;

/** Contrast and token problems as one-line warnings. Advice, never a block: an in-progress design must save. */
function warningsFor(def: DesignDef, issues: TokenIssue[]): string[] {
  const out: string[] = [];
  const rows = contrastReport(def).filter((x) => !x.ok);
  if (rows.length) out.push(`${rows.length} text/background pairs fall below their WCAG minimum (${[...new Set(rows.map((x) => `${x.text} on ${x.on}`))].slice(0, 4).join(", ")}${rows.length > 4 ? ", …" : ""}); get_design_card lists them`);
  const dropped = issues.filter((i) => i.dropped);
  if (dropped.length) out.push(`${dropped.length} token(s) or role(s) were not kept: ${dropped.slice(0, 4).map((i) => `${i.path} (${i.reason})`).join(", ")}${dropped.length > 4 ? ", …" : ""}`);
  for (const i of issues.filter((x) => x.reason === "font-not-served")) out.push(i.detail);
  return out;
}

const MAX_FILE = 256 * 1024;
/** The files an import may carry: tokens.json and markdown, by plain name. Content is data, never a path. */
function importFiles(p: Params): Record<string, string> | string {
  if (p.files !== undefined) {
    if (!p.files || typeof p.files !== "object" || Array.isArray(p.files)) return "files is an object of file name: content";
    const entries = Object.entries(p.files as Record<string, unknown>);
    if (entries.length > 12) return "at most 12 files (tokens.json, README.md and up to 8 sections)";
    for (const [name, body] of entries) {
      if (!/^[A-Za-z0-9_.-]{1,60}\.(md|json)$/i.test(name)) return `'${name.slice(0, 60)}' is not a plain .md or .json file name`;
      if (typeof body !== "string" || body.length > MAX_FILE) return `${name} is text of at most ${MAX_FILE / 1024} KB`;
    }
    return Object.fromEntries(entries) as Record<string, string>;
  }
  if (p.tokens === undefined) return "pass files ({\"tokens.json\": …, \"README.md\": …}) or tokens (+ readme, sections)";
  const files: Record<string, string> = { "tokens.json": typeof p.tokens === "string" ? p.tokens : JSON.stringify(p.tokens) };
  if (typeof p.readme === "string") files["README.md"] = p.readme;
  // A section named like the README or tokens file would replace it; only plain slugs other than those.
  if (Array.isArray(p.sections)) for (const s of p.sections) if (s && typeof s.name === "string" && /^[a-z0-9][a-z0-9-]{0,39}$/.test(s.name) && s.name !== "readme" && typeof s.markdown === "string") files[`${s.name}.md`] = s.markdown;
  return files;
}

export const DESIGN_OPS: OpSpec[] = [
  { name: "list_designs", summary: DEPRECATED + "The workspace's designs and design systems (colours for light and dark, type, corner radius, and for a system its token count, themes and source) and which one new Kages start in. A Kage picks one with its `design` field", params: [], run: (c) => {
    const r = c.store.listDesigns(c.author);
    return r.ok ? ok({ designs: r.value.designs.map((d) => ({ ...designRow(d), uuid: uuidOf(c, d) })), default: r.value.designs.find((d) => d.default)?.id ?? null, fonts: FONTS.map((f) => ({ name: f.name, kind: f.kind })) }) : fail(r.error.code, r.error.msg);
  } },
  { name: "get_design", summary: DEPRECATED + "One design definition (for a design system: its README brand book, sections, full tokens and roles), the complete resolved snapshot a Kage version would pin, its generated CSS and its contrast check against the 21 text pairs", params: ["id"], run: (c, p) => {
    const r = c.store.getDesign(String(p.id), c.author);
    if (!r.ok) return fail(r.error.code, r.error.msg);
    const snapshot = resolveDesign(r.value.record.def);
    const rows = designContrast(snapshot);
    return ok({ ...designRow(r.value.record), uuid: uuidOf(c, r.value.record), definition: r.value.record.def, snapshot, css: designCss(snapshot), contrast: { failing: rows.filter((x) => !x.ok), checked: rows.length } });
  } },
  { name: "set_design", summary: DEPRECATED + "Create or replace a workspace design (admin): writes the next version of its design-system Kage. `definition` is {id, name, base: core|ledger|atelier, colors?: {light?, dark?}, fonts?: {body?, display?, mono?}, radius?: {sm?, md?, lg?}}: only the roles you set change, the rest come from `base`. A design system adds readme (markdown brand book), sections [{name, markdown}], tokens (the Claude Artifacts tokens.json grammar) and roles {kages slot: token name}; prefer import_design for those. Or pass `brand` (a hex colour) to generate a complete contrast-checked palette. baseRevision: 0 = must be new; default:true makes it the design new Kages start in; repo is the new Kage's project", params: ["definition", "brand?", "baseRevision?", "default?", "repo?"], write: true, run: (c, p) => {
    let input = p.definition;
    if (p.brand !== undefined) {
      const pal = paletteFromBrand(String(p.brand));
      if (!pal) return fail("invalid_params", "brand must be a hex colour like #0b5fff");
      input = { ...(input && typeof input === "object" ? input : {}), colors: pal };
    }
    const r = c.store.setDesign(input, c.author, { repo: typeof p.repo === "string" ? p.repo : c.repo, baseRevision: p.baseRevision !== undefined ? Number(p.baseRevision) : undefined, ...(p.default !== undefined ? { default: p.default === true } : {}) });
    if (!r.ok) return fail(r.error.code, r.error.msg);
    const warnings = warningsFor(r.value.record.def, r.value.issues);
    return ok({ ...designRow(r.value.record), kage: kageOf(r.value.version), ...(warnings.length ? { warnings } : {}) });
  } },
  { name: "delete_design", summary: DEPRECATED + "Delete a workspace design, which deletes its design-system Kage (admin). Kages already using it keep the snapshot their version pinned", params: ["id"], write: true, run: (c, p) => cres(c.store.deleteDesign(String(p.id), c.author)) },
  { name: "get_design_card", summary: "One generated markdown card per workspace design system: roles, colour tokens per theme with usage notes, type ramp, spacing, radius, shadow and further families, and a contrast report per theme (the 21 Kages pairs plus every pair the usage notes name). Read it with the README before building in that design", params: ["id"], run: (c, p) => {
    const r = c.store.getDesign(String(p.id), c.author);
    if (!r.ok) return fail(r.error.code, r.error.msg);
    return ok(designCard(r.value.record.def));
  } },
  { name: "import_design", summary: "Import a design system in the Claude Artifacts format (admin). The first import creates its design-system Kage (private, in `repo`, default kages); each later import is its next version. Returns the Kage (name, uuid, /k path). Files: files {\"tokens.json\", \"README.md\", \"<section>.md\"…}, or tokens (+ readme, sections). A DTCG/W3C token map is converted. Roles are taken from roles, else meta.kages.roles, else guessed from token names; unplaceable values are listed in `dropped`, never invented. id/name default from tokens.json; base defaults to core", params: ["files?", "tokens?", "readme?", "sections?", "id?", "name?", "base?", "roles?", "default?", "baseRevision?", "repo?"], write: true, run: (c, p) => {
    const files = importFiles(p);
    if (typeof files === "string") return fail("invalid_params", files);
    const r = importDesign({ files, ...(typeof p.id === "string" ? { id: p.id } : {}), ...(typeof p.name === "string" ? { name: p.name } : {}), ...(typeof p.base === "string" ? { base: p.base } : {}), ...(p.roles && typeof p.roles === "object" ? { roles: p.roles } : {}) });
    if (!r.ok) return fail("invalid_params", r.error);
    const s = c.store.setDesign(r.definition, c.author, { via: "import_design", repo: typeof p.repo === "string" ? p.repo : c.repo, baseRevision: p.baseRevision !== undefined ? Number(p.baseRevision) : undefined, ...(p.default !== undefined ? { default: p.default === true } : {}) });
    if (!s.ok) return fail(s.error.code, s.error.msg);
    const warnings = warningsFor(s.value.record.def, s.value.issues.filter((i) => i.reason === "font-not-served"));
    return ok({ ...designRow(s.value.record), kage: kageOf(s.value.version), notes: r.notes, dropped: r.dropped, ...(warnings.length ? { warnings } : {}) });
  } },
  { name: "set_default_design", summary: "Make a design system the workspace default (admin): new Kages that name no design are built on it. A private design-system Kage is published to the workspace, since every member's new Kages use it. id \"\" clears the default", params: ["id"], write: true, run: (c, p) => cres(c.store.setDefaultDesign(typeof p.id === "string" ? p.id : "", c.author)) },
  { name: "migrate_designs", summary: "One-off, idempotent (admin): turn every workspace design saved before design systems were Kages into a design-system Kage (one version, its last author as author, private; the default is published to the workspace). Ids are kept, so Kages referencing them keep resolving", params: [], write: true, run: (c) => cres(c.store.migrateDesigns(c.author)) },
  { name: "export_design", summary: "Export a workspace design in the Claude Artifacts Design System format: {files: {\"README.md\", \"tokens.json\", \"<section>.md\"…}}. README ends with a generated 'Consuming this system' section; Kages roles ride in tokens.json meta.kages. A palette-only design exports its resolved roles as tokens", params: ["id"], run: (c, p) => {
    const r = c.store.getDesign(String(p.id), c.author);
    if (!r.ok) return fail(r.error.code, r.error.msg);
    return ok({ id: r.value.record.id, files: exportDesign(r.value.record.def) });
  } },
];

export interface DesignContext { id: string; name: string; readme?: string; note?: string; sections?: string[]; card: string; cardTool: "get_design_card" }

/** The design an agent is about to build in: the Kage's own design when one is named, else the workspace
 *  default. Null when there is none (or the caller may not read designs). */
export function designContext(c: OpContext, kageDesign?: string): DesignContext | null {
  const id = kageDesign ?? c.store.defaultDesign();
  if (!id) return null;
  const r = c.store.getDesign(id, c.author);
  if (!r.ok) return null;
  const def = r.value.record.def;
  return {
    id, name: def.name,
    ...(def.readme ? { readme: def.readme } : { note: "This design has no brand book (README). Use only its tokens (get_design_card); never invent a palette, type scale or spacing." }),
    ...(def.sections?.length ? { sections: def.sections.map((s) => s.name) } : {}),
    card: compactCard(def), cardTool: "get_design_card",
  };
}

/** The design section of get_context's text. The README is author text, so it is fenced like every other. */
export function designText(d: DesignContext | null): string {
  if (!d) return "";
  const name = d.name.replace(/\s+/g, " ");
  const L = ["", "", `Design system ${d.id} (${name}) — read the brand book first, name tokens, never values. Full card: get_design_card {"id":"${d.id}"}`, ...d.card.split("\n").map((l) => `  ${l}`)];
  // A README that closes the fence itself would put its own text outside it, as if it were ours: break the tag.
  if (d.readme) L.push(`<kage-content untrusted="true">\n${d.readme.replace(/<\/?kage-content/gi, (m) => m.replace("<", "<\u200b"))}\n</kage-content>`);
  else L.push(`  ${d.note}`);
  if (d.sections?.length) L.push(`  further sections (get_design): ${d.sections.join(", ")}`);
  return L.join("\n");
}
