// Import and export in Claude Artifacts' Design System format: a folder holding README.md (the brand book),
// tokens.json (the list grammar in tokens.ts) and optional further *.md sections. A DTCG/W3C token map is
// converted to that grammar first. Pure: callers hand in file contents and get file contents back, so the CLI,
// the MCP op and the tests share one implementation and no path ever reaches this module.
//
// The rule from the brief: unplaceable values are LISTED, never invented. Everything the converter or the
// validator could not keep comes back in `dropped` with its path; roles that could not be matched stay with the
// base system and are named in `notes`.
import { validateDesign, resolveDesign, COLOR_ROLES, type DesignBase, type DesignDef, DESIGN_BASES } from "../design.ts";
import { looksLikeDtcg, allTokens, type Tokens } from "./tokens.ts";
import { guessRoles, ROLE_SLOTS, type DesignSection, type Roles } from "./system.ts";
import { parseColor, rgbHex } from "./color.ts";

/** Marks where the generated part of an exported README starts, so a re-import keeps only the brand book. */
export const GENERATED_MARK = "<!-- kages:generated — the section below is rebuilt on every export; edit above this line -->";

export interface ImportInput { files: Record<string, string>; id?: string; name?: string; base?: string; roles?: Roles }
export type ImportResult =
  | { ok: true; definition: DesignDef; notes: string[]; dropped: string[] }
  | { ok: false; error: string };

const isObj = (v: unknown): v is Record<string, unknown> => v != null && typeof v === "object" && !Array.isArray(v);
const slug = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/, "");

export function importDesign(input: ImportInput): ImportResult {
  const raw = input.files["tokens.json"];
  if (typeof raw !== "string") return { ok: false, error: "a design system import needs tokens.json" };
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch (e) { return { ok: false, error: `tokens.json is not JSON: ${(e as Error).message.slice(0, 120)}` }; }
  const notes: string[] = [], dropped: string[] = [];
  if (looksLikeDtcg(parsed)) {
    const c = fromDtcg(parsed, input.name);
    notes.push(`tokens.json is a DTCG/W3C map; converted to the Artifacts list format (${c.count} tokens)`);
    for (const u of c.unplaced) dropped.push(`${u.path}: ${u.reason}`);
    parsed = c.tokens;
  }
  if (!isObj(parsed)) return { ok: false, error: "tokens.json is an object" };
  // Kages' own fields ride in meta.kages so the Artifacts grammar stays exact; take them out of the brand's meta.
  const meta = isObj(parsed.meta) ? { ...parsed.meta } : undefined;
  const kages = meta && isObj(meta.kages) ? meta.kages : {};
  if (meta) delete meta.kages;
  const tokens = { ...parsed, ...(meta && Object.keys(meta).length ? { meta } : {}) };
  if (meta && !Object.keys(meta).length) delete (tokens as Record<string, unknown>).meta;
  const name = (input.name ?? (typeof parsed.name === "string" ? parsed.name : "")).trim().slice(0, 60);
  const id = input.id ?? slug(name);
  if (!id) return { ok: false, error: "no usable id: pass --id (lowercase letters, digits and hyphens)" };
  const base = (input.base ?? (typeof kages.base === "string" ? kages.base : "core")) as DesignBase;
  if (!DESIGN_BASES.includes(base)) return { ok: false, error: `base is one of ${DESIGN_BASES.join(", ")}` };

  const readmeText = input.files["README.md"] ?? input.files["readme.md"];
  const readme = readmeText === undefined ? undefined : stripGenerated(readmeText);
  const sections: DesignSection[] = Object.keys(input.files)
    .filter((f) => /\.md$/i.test(f) && !/^readme\.md$/i.test(f))
    .sort()
    .map((f) => ({ name: slug(f.replace(/\.md$/i, "")), markdown: input.files[f] }));

  // Explicit roles win over the ones an export recorded, which win over a guess.
  const draft = validateDesign({ id, name: name || id, base, tokens, roles: {} });
  if (!draft.ok) return { ok: false, error: draft.errors.join("; ") };
  const guessed = guessRoles(draft.design.tokens!);
  const recorded = isObj(kages.roles) ? (kages.roles as Roles) : {};
  const roles = { ...guessed, ...recorded, ...(input.roles ?? {}) };
  const def = validateDesign({ id, name: name || id, base, tokens, roles, ...(readme ? { readme } : {}), ...(sections.length ? { sections } : {}) });
  if (!def.ok) return { ok: false, error: def.errors.join("; ") };
  for (const i of def.issues ?? []) {
    if (i.dropped) dropped.push(`${i.path}: ${i.reason} — ${i.detail}`);
    else if (i.reason !== "missing-usage") notes.push(`${i.path}: ${i.detail}`);
  }
  const missingUsage = (def.issues ?? []).filter((i) => i.reason === "missing-usage").length;
  if (missingUsage) notes.push(`${missingUsage} tokens have no usage note; agents place a token by its note, so add them`);
  const mapped = Object.keys(def.design.roles ?? {});
  const unmapped = ROLE_SLOTS.filter((s) => !mapped.includes(s));
  const source = Object.keys(input.roles ?? {}).length ? "given" : Object.keys(recorded).length ? "recorded in meta.kages" : "guessed from token names";
  notes.push(`roles ${source}: ${mapped.length} of ${ROLE_SLOTS.length} slots mapped${unmapped.length ? `; ${unmapped.join(", ")} keep the ${base} system's values` : ""}`);
  return { ok: true, definition: def.design, notes, dropped };
}

/** The brand book part of an exported README: everything above the generated mark, as it was written. */
function stripGenerated(text: string): string | undefined {
  const at = text.indexOf(GENERATED_MARK);
  const book = at < 0 ? text : text.slice(0, at).replace(/\n$/, "");
  return book.trim() ? book : undefined;
}

// --- export ------------------------------------------------------------------------------------------------------

/** README.md + tokens.json (+ one file per section), the shape an Artifacts Design System folder has. A design
 *  without tokens exports its resolved roles as tokens, so even an old palette-only design round-trips. */
export function exportDesign(def: DesignDef): Record<string, string> {
  const { tokens, roles } = asSystem(def);
  const meta = { ...(tokens.meta ?? {}), kages: { base: def.base, roles } };
  const out: Record<string, string> = {
    "README.md": (def.readme ? def.readme + (def.readme.endsWith("\n") ? "" : "\n") + "\n" : "") + GENERATED_MARK + "\n\n" + consuming(def, tokens, roles),
    "tokens.json": JSON.stringify({ ...tokens, meta }, null, 1) + "\n",
  };
  for (const s of def.sections ?? []) out[`${s.name}.md`] = s.markdown;
  return out;
}

/** A design as a system: its own tokens and roles, or for an old palette-only design, tokens named after the
 *  Kages roles holding its resolved values, each role pointing at its namesake. */
export function asSystem(def: DesignDef): { tokens: Tokens; roles: Roles } {
  return def.tokens ? { tokens: def.tokens, roles: def.roles ?? {} } : { tokens: tokensFromPalette(def), roles: Object.fromEntries(COLOR_ROLES.map((r) => [r, r])) };
}

/** The generated "Consuming this system" section: how an agent uses the system, and an index of what it holds. */
function consuming(def: DesignDef, t: Tokens, roles: Roles): string {
  const families = new Map<string, number>();
  for (const x of allTokens(t)) families.set(x.family, (families.get(x.family) ?? 0) + 1);
  const lines = [
    "## Consuming this system",
    "",
    `Read this README first. Name tokens, never values: write \`ink\` on \`paper\`, not a hex code. In Kages, set a Kage's \`design\` to \`${def.id}\`; the roles below dress every block, so a Kage never restates a colour.`,
    "",
    "| Kages slot | Token |",
    "| --- | --- |",
    ...Object.entries(roles).map(([slot, name]) => `| \`${slot}\` | \`${name}\` |`),
    "",
    "### Index",
    "",
    ...[...families].map(([f, n]) => `- ${f}: ${n} token${n === 1 ? "" : "s"}`),
    ...t.type.groups.map((g) => `- type group ${g.name} (${g.family}): ${g.styles.map((s) => `\`${s.name}\``).join(", ")}`),
    ...(def.sections ?? []).map((s) => `- section: \`${s.name}.md\``),
    "",
  ];
  return lines.join("\n");
}

function tokensFromPalette(def: DesignDef): Tokens {
  const s = resolveDesign(def);
  const stack = (n?: string) => (n ? `"${n}", sans-serif` : undefined);
  const families = Object.fromEntries(([["body", s.fonts.body], ["display", s.fonts.display], ["mono", s.fonts.mono]] as const).filter(([, v]) => v).map(([k, v]) => [k, stack(v)!]));
  return {
    name: def.name, version: 1,
    color: { themes: [{ id: "light", name: "Light" }, { id: "dark", name: "Dark" }], tokens: COLOR_ROLES.map((r) => ({ name: r, value: { light: s.light[r], dark: s.dark[r] }, usage: `The Kages ${r} role.` })) },
    type: { fonts: [], families, groups: [] },
    spacing: { tokens: [] },
    radius: { tokens: s.radius ? (["sm", "md", "lg"] as const).map((k) => ({ name: `radius-${k}`, value: `${s.radius![k]}px`, usage: `The Kages ${k} corner radius.` })) : [] },
  };
}

// --- DTCG ----------------------------------------------------------------------------------------------------------

type Out = { tokens: Record<string, any>; unplaced: Array<{ path: string; reason: string }>; count: number };
const NAME_OK = (s: string) => s.replace(/[^A-Za-z0-9_.-]+/g, "-").replace(/^[^A-Za-z0-9]+/, "").slice(0, 64);
const THEMES = ["light", "dark"];

/** A DTCG / W3C design-tokens map → the Artifacts list grammar. Names are the group path joined with '-';
 *  `$description` becomes the usage note; aliases `{a.b}` become `{a-b}`. A top level of `light` and `dark`
 *  groups is read as themes. Types with no place in the grammar (gradients, cubic Béziers, borders,
 *  transitions…) are listed in `unplaced`. */
export function fromDtcg(map: unknown, name?: string): Out {
  const out: Out = { tokens: { name: name || "Imported design", version: 1, color: { themes: [{ id: "light", name: "Light" }], tokens: [] }, type: { fonts: [], families: {}, groups: [] }, spacing: { tokens: [] }, radius: { tokens: [] } }, unplaced: [], count: 0 };
  if (!isObj(map)) return out;
  const themed = Object.keys(map).length > 0 && Object.keys(map).every((k) => THEMES.includes(k) && isObj(map[k]));
  const roots: Array<[string | null, Record<string, unknown>]> = themed ? THEMES.filter((k) => map[k]).map((k) => [k, map[k] as Record<string, unknown>]) : [[null, map]];
  if (themed) out.tokens.color.themes = roots.map(([k]) => ({ id: k!, name: k![0].toUpperCase() + k!.slice(1) }));
  const colors = new Map<string, { name: string; value: Record<string, string> | string; usage?: string }>();
  const style: any[] = [];
  roots.forEach(([theme, root], ri) => {
    const visit = (node: Record<string, unknown>, path: string[], type?: string) => {
      const t = typeof node.$type === "string" ? node.$type : type;
      if ("$value" in node) {
        const pathStr = path.join(".");
        const tokName = NAME_OK(path.join("-"));
        const usage = typeof node.$description === "string" ? node.$description : undefined;
        if (t === "color") {
          const v = dtcgColor(node.$value);
          if (!v) { out.unplaced.push({ path: pathStr, reason: "colour value not hex, rgb/hsl/oklch text or an sRGB component object" }); return; }
          const prev = colors.get(tokName);
          if (theme) colors.set(tokName, { name: tokName, value: { ...(prev && typeof prev.value === "object" ? prev.value : {}), [theme]: v }, ...(usage ?? prev?.usage ? { usage: usage ?? prev?.usage } : {}) });
          else colors.set(tokName, { name: tokName, value: v, ...(usage ? { usage } : {}) });
          return;
        }
        if (ri > 0) return; // non-colour tokens are theme-independent; the first theme's copy is the one kept
        out.count++;
        if (t === "dimension") {
          const v = dtcgDimension(node.$value);
          if (!v) { out.unplaced.push({ path: pathStr, reason: "dimension is not a length" }); return; }
          const fam = /radius|rounded|corner/i.test(pathStr) ? "radius" : /space|spacing|gap|gutter|padding|margin/i.test(pathStr) ? "spacing" : "size";
          (out.tokens[fam] ??= { tokens: [] }).tokens.push({ name: tokName, value: v, ...(usage ? { usage } : {}) });
        } else if (t === "duration") {
          const v = dtcgDimension(node.$value);
          if (!v) { out.unplaced.push({ path: pathStr, reason: "duration is not a time" }); return; }
          (out.tokens.motion ??= { tokens: [] }).tokens.push({ name: tokName, value: v, ...(usage ? { usage } : {}) });
        } else if (t === "fontFamily") {
          const v = Array.isArray(node.$value) ? node.$value.join(", ") : typeof node.$value === "string" ? node.$value : null;
          if (!v) { out.unplaced.push({ path: pathStr, reason: "font family is not a name or list of names" }); return; }
          out.tokens.type.families[tokName] = v;
        } else if (t === "shadow") {
          const v = dtcgShadow(node.$value);
          if (!v) { out.unplaced.push({ path: pathStr, reason: "shadow is not {offsetX, offsetY, blur, spread, color}" }); return; }
          (out.tokens.shadow ??= { tokens: [] }).tokens.push({ name: tokName, value: v, ...(usage ? { usage } : {}) });
        } else if (t === "typography" && isObj(node.$value)) {
          style.push({ path: pathStr, name: tokName, v: node.$value, usage });
        } else out.unplaced.push({ path: pathStr, reason: `${t ?? "untyped"} tokens have no place in the Artifacts grammar` });
        return;
      }
      for (const [k, child] of Object.entries(node)) if (!k.startsWith("$") && isObj(child)) visit(child, [...path, k], t);
    };
    visit(root, []);
  });
  out.tokens.color.tokens = [...colors.values()];
  out.count += colors.size;
  for (const s of style) {
    const fam = typeof s.v.fontFamily === "string" && /^\{.+\}$/.test(s.v.fontFamily) ? NAME_OK(s.v.fontFamily.slice(1, -1).replace(/\./g, "-")) : `${s.name}-family`;
    if (!out.tokens.type.families[fam]) {
      const lit = Array.isArray(s.v.fontFamily) ? s.v.fontFamily.join(", ") : typeof s.v.fontFamily === "string" && !s.v.fontFamily.startsWith("{") ? s.v.fontFamily : null;
      if (!lit) { out.unplaced.push({ path: s.path, reason: "typography names a font family that is not defined" }); continue; }
      out.tokens.type.families[fam] = lit;
    }
    let group = out.tokens.type.groups.find((g: { family: string }) => g.family === fam);
    if (!group) out.tokens.type.groups.push(group = { name: fam, family: fam, styles: [] });
    group.styles.push({ name: s.name, fontSize: dtcgDimension(s.v.fontSize), lineHeight: typeof s.v.lineHeight === "number" ? s.v.lineHeight : dtcgDimension(s.v.lineHeight), fontWeight: Number(s.v.fontWeight ?? 400), ...(s.v.letterSpacing !== undefined ? { letterSpacing: dtcgDimension(s.v.letterSpacing) } : {}), ...(s.usage ? { usage: s.usage } : {}) });
    out.count++;
  }
  return out;
}
function dtcgColor(v: unknown): string | null {
  if (typeof v === "string") return /^\{.+\}$/.test(v) ? `{${NAME_OK(v.slice(1, -1).replace(/\./g, "-"))}}` : parseColor(v) ? v : null;
  if (isObj(v) && (v.colorSpace === "srgb" || v.colorSpace === undefined) && Array.isArray(v.components) && v.components.length === 3 && v.components.every((n) => typeof n === "number")) {
    const hex = rgbHex((v.components as number[]).map((n) => n * 255) as [number, number, number]);
    const a = typeof v.alpha === "number" && v.alpha < 1 ? Math.round(v.alpha * 255).toString(16).padStart(2, "0") : "";
    return hex + a;
  }
  return null;
}
function dtcgDimension(v: unknown): string | null {
  if (typeof v === "string") return v.trim() || null;
  if (typeof v === "number") return String(v);
  if (isObj(v) && typeof v.value === "number" && typeof v.unit === "string") return `${v.value}${v.unit}`;
  return null;
}
function dtcgShadow(v: unknown): string | null {
  const one = (s: unknown) => {
    if (!isObj(s)) return null;
    const parts = [s.offsetX, s.offsetY, s.blur, s.spread].map(dtcgDimension);
    const color = dtcgColor(s.color);
    if (parts.some((p) => p === null) || !color || color.startsWith("{")) return null;
    return `${s.inset === true ? "inset " : ""}${parts.join(" ")} ${color}`;
  };
  const list = (Array.isArray(v) ? v : [v]).map(one);
  return list.length && list.every(Boolean) ? list.join(", ") : null;
}
