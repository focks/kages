// What an agent reads about a design system: the full card (get_design_card) and the compact one get_context
// carries, plus the contrast report both draw on. Generated from the definition alone, so the card can never
// disagree with what renders.
//
// Contrast covers two sets of pairs, in EVERY theme: the 21 pairs every Kages system keeps readable (on the
// palettes the roles produce, i.e. exactly what renders), and every pair a brand's own usage notes declare
// ("text on result-sheet-ink"). A failing pair is reported, never altered: a source's value stays exact.
import { designContrast, resolveDesign, type DesignDef } from "../design.ts";
import { otherFamilies, resolveColors, themeModes, cssLength, type Tokens } from "./tokens.ts";
import { over, ratio, type RGB } from "./color.ts";
import { asSystem } from "./interop.ts";
import type { Roles } from "./system.ts";

export interface PairRow { theme: string; text: string; on: string; ratio: number; min: number; ok: boolean; source: "kages" | "usage"; role: string }

// A pair whose foreground is a boundary, focus ring, icon or mark needs 3:1, not the 4.5:1 of text.
const NON_TEXT = /border|focus|ring|outline|icon|stroke|divider|\bmarks?\b|progress|large/i;
const ON = /\bon\s+`?([A-Za-z0-9][A-Za-z0-9_.-]*[A-Za-z0-9])`?/g;

/** Pairs named in usage notes: token T whose note says "… on X", X another colour token. */
export function usagePairs(t: Tokens): Array<{ text: string; on: string; min: number; role: string }> {
  const names = new Set(t.color.tokens.map((x) => x.name));
  const out: Array<{ text: string; on: string; min: number; role: string }> = [];
  for (const tok of t.color.tokens) {
    if (!tok.usage) continue;
    for (const m of tok.usage.matchAll(ON)) {
      if (m[1] === tok.name || !names.has(m[1]) || out.some((p) => p.text === tok.name && p.on === m[1])) continue;
      out.push({ text: tok.name, on: m[1], min: NON_TEXT.test(tok.name + " " + tok.usage) ? 3 : 4.5, role: tok.usage.slice(0, 120) });
    }
  }
  return out;
}

export function contrastReport(def: DesignDef): PairRow[] {
  const { tokens } = asSystem(def);
  const modes = themeModes(tokens);
  const rows: PairRow[] = designContrast(resolveDesign(def)).map((r) => ({ theme: modes[r.mode], text: r.text, on: r.on, ratio: r.ratio, min: r.min, ok: r.ok, source: "kages", role: r.role }));
  if (!def.tokens) return rows;
  const colors = resolveColors(tokens), pairs = usagePairs(tokens);
  for (const th of tokens.color.themes) {
    const ground: RGB = th.id === modes.dark && modes.dark !== modes.light ? [0, 0, 0] : [255, 255, 255];
    for (const p of pairs) {
      const fg = colors[th.id]?.[p.text], bg = colors[th.id]?.[p.on];
      if (!fg || !bg) continue;
      const back = over(bg, ground);
      const r = ratio(over(fg, back), back);
      rows.push({ theme: th.id, text: p.text, on: p.on, ratio: r, min: p.min, ok: r >= p.min, source: "usage", role: p.role });
    }
  }
  return rows;
}

const cell = (s: string | undefined) => (s ?? "").replace(/\|/g, "\\|").replace(/\s*\n\s*/g, " ");

/** The full card: brand book pointer, roles, colour per theme with usage, type ramp, scales, contrast per theme. */
export function designCard(def: DesignDef): { markdown: string; contrast: { rows: PairRow[]; failing: PairRow[]; checked: number } } {
  const { tokens, roles } = asSystem(def);
  const colors = resolveColors(tokens), themes = tokens.color.themes;
  const rows = contrastReport(def), failing = rows.filter((r) => !r.ok);
  const L: string[] = [`# ${def.name} — design system card`, ""];
  const src = tokens.meta && typeof tokens.meta.source === "string" ? ` Source: ${cell(String(tokens.meta.source))}${typeof tokens.meta.repo === "string" ? ` (${cell(tokens.meta.repo)})` : ""}.` : "";
  const last = def.lastChange ? ` Last change: ${cell(def.lastChange.by)} via ${cell(def.lastChange.via)} at ${def.lastChange.at}.` : "";
  L.push(`Design \`${def.id}\` on base \`${def.base}\`.${src}${last}`, "");
  L.push(def.readme
    ? `Brand book: README (${Math.ceil(def.readme.length / 1024)} KB)${def.sections?.length ? ` and sections ${def.sections.map((s) => `\`${s.name}\``).join(", ")}` : ""}. Read it before building (get_design or get_context). Name tokens, never values.`
    : "No brand book: this design has no README. Use only the tokens below and never invent a palette, type scale or spacing.", "");
  const snap = resolveDesign(def);
  L.push("## Roles", "", "How this system dresses Kages' own slots. An unmapped slot keeps the base system's value.", "", "| Kages slot | Token | Light | Dark |", "| --- | --- | --- | --- |");
  for (const [slot, name] of Object.entries(roles)) {
    const lv = (snap.light as Record<string, string>)[slot], dv = (snap.dark as Record<string, string>)[slot];
    L.push(`| \`${slot}\` | \`${name}\` | ${lv ?? "—"} | ${dv ?? "—"} |`);
  }
  L.push("", "## Colour", "", `Themes: ${themes.map((t) => `${t.id} (${cell(t.name)})`).join(", ")}.`, "", `| Token | ${themes.map((t) => cell(t.name)).join(" | ")} | Usage |`, `| --- | ${themes.map(() => "---").join(" | ")} | --- |`);
  for (const tok of tokens.color.tokens) L.push(`| \`${tok.name}\` | ${themes.map((t) => colors[t.id]?.[tok.name]?.css ?? "—").join(" | ")} | ${cell(tok.usage)} |`);
  L.push("", "## Type ramp", "");
  for (const [k, v] of Object.entries(tokens.type.families)) L.push(`- \`${k}\`: ${cell(v)}`);
  if (tokens.type.groups.length) {
    L.push("", "| Style | Family | Size / line | Weight | Usage |", "| --- | --- | --- | --- | --- |");
    for (const g of tokens.type.groups) for (const s of g.styles) L.push(`| \`${s.name}\` | ${g.family} | ${s.fontSize} / ${s.lineHeight} | ${s.fontWeight} | ${cell(s.usage)} |`);
  } else L.push("", "No type styles.");
  const family = (title: string, list: Array<{ name: string; value: unknown; usage?: string }>) => {
    if (!list.length) return;
    L.push("", `## ${title}`, "", "| Token | Value | Usage |", "| --- | --- | --- |");
    for (const t of list) L.push(`| \`${t.name}\` | ${cell(typeof t.value === "string" ? t.value : Object.entries(t.value as Record<string, string>).map(([k, v]) => `${k}: ${v}`).join("; "))} | ${cell(t.usage)} |`);
  };
  family("Spacing", tokens.spacing.tokens);
  family("Radius", tokens.radius.tokens);
  family("Shadow", tokens.shadow?.tokens ?? []);
  for (const [k, fam] of otherFamilies(tokens)) family(k, fam.tokens);
  L.push("", "## Contrast", "", "WCAG 2.x: text 4.5:1; borders, focus rings, icons and marks 3:1; checked in every theme. Failing pairs are reported, not changed.");
  for (const th of themes) {
    const mine = rows.filter((r) => r.theme === th.id);
    if (!mine.length) continue;
    const bad = mine.filter((r) => !r.ok);
    L.push("", `### ${cell(th.name)}`, "", bad.length ? `${bad.length} failing of ${mine.length}:` : `All ${mine.length} pairs pass.`);
    for (const r of bad) L.push(`- \`${r.text}\` on \`${r.on}\`: ${r.ratio}:1, needs ${r.min}:1 (${r.source === "kages" ? "Kages pair" : "named in a usage note"}: ${cell(r.role)})`);
  }
  return { markdown: L.join("\n") + "\n", contrast: { rows, failing, checked: rows.length } };
}

/** A few lines get_context carries: the roles with their values, the type ramp, the scales, the contrast count. */
export function compactCard(def: DesignDef): string {
  const { tokens, roles } = asSystem(def);
  const snap = resolveDesign(def);
  const colorRoles = Object.entries(roles).filter(([slot]) => slot in snap.light);
  const lines = [`Roles: ${colorRoles.map(([slot, n]) => `${slot} → ${n} (${(snap.light as Record<string, string>)[slot]} / ${(snap.dark as Record<string, string>)[slot]})`).join(", ") || "none mapped (base system colours)"}`];
  const styles = tokens.type.groups.flatMap((g) => g.styles.map((s) => `${s.name} ${cssLength(s.fontSize)}/${typeof s.lineHeight === "number" ? s.lineHeight : cssLength(s.lineHeight)} ${s.fontWeight} (${g.family})`));
  if (styles.length) lines.push(`Type: ${styles.join(" · ")}`);
  const scale = (title: string, list: Array<{ name: string; value: unknown }>) => { if (list.length) lines.push(`${title}: ${list.map((t) => `${t.name} ${typeof t.value === "string" ? t.value : "(themed)"}`).join(", ")}`); };
  scale("Spacing", tokens.spacing.tokens);
  scale("Radius", tokens.radius.tokens);
  const failing = contrastReport(def).filter((r) => !r.ok).length;
  lines.push(`Contrast: ${failing ? `${failing} failing pair(s); get_design_card lists them` : "every checked pair passes"}`);
  return lines.join("\n");
}

export type { Roles };
