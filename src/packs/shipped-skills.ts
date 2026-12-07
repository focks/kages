// The seven skills every harness receives, composed from one set of sources. Plugins, `kages install`,
// `kages setup skills` and get_authoring_guide all read this module, so an agent gets the same file
// at the same path whichever way it arrived. Bodies come from the developer skills (packed into
// form-skills.json because the single-file CLI cannot read .claude/ at runtime), the converter
// recipes, the decision pack and the per-system packs; nothing here is written twice.
//
// Failure mode guarded: a body that names a sibling by its developer or pre-merge name sends the
// agent looking for a skill that is not installed. Every such name is rewritten to a path inside
// the seven, and shipped-skills.test.ts fails on any kages-* name that is not one of them.
import formSkillsJson from "./form-skills.json" with { type: "json" };
import { yamlStr } from "./frontmatter.ts";
import { kagesSkillFiles } from "./packs.ts";
import { CONVERT_FINISH, CONVERT_SOURCES, CONVERT_START } from "./convert-skill.ts";
import { decisionSkillMd } from "./decision-skill.ts";
import { systems } from "../engine/data.ts";

export const SHIPPED = ["kages", "kages-design", "kages-design-systems", "kages-visuals", "kages-page-forms", "kages-convert", "kages-review"] as const;
export type ShippedName = (typeof SHIPPED)[number];
export interface ShippedSkill { name: ShippedName; description: string; files: Record<string, string> }
type Home = { skill: ShippedName; path: string };

const forms = new Map(formSkillsJson.map((f) => [f.source, f]));
const body = (source: string) => {
  const f = forms.get(source);
  if (!f) throw new Error(`form-skills.json has no ${source}: run npm run build:form-skills`);
  return f.body;
};

/** Where each developer skill's body lands. A body that becomes SKILL.md keeps its sections; the rest are references. */
const DEV_HOMES: Record<string, Home> = {
  "kage-design": { skill: "kages-design", path: "SKILL.md" },
  "artifact-design": { skill: "kages-design", path: "reference/artifact-design.md" },
  "artifact-art-direction": { skill: "kages-design", path: "reference/art-direction.md" },
  "coherent-presentation": { skill: "kages-design", path: "reference/coherent-presentation.md" },
  "diagram-authoring": { skill: "kages-visuals", path: "SKILL.md" },
  "kage-diagramming": { skill: "kages-visuals", path: "reference/diagramming.md" },
  "graph-interaction-levels": { skill: "kages-visuals", path: "reference/interaction-levels.md" },
  "report-kages": { skill: "kages-page-forms", path: "reference/report.md" },
  "answer-pages": { skill: "kages-page-forms", path: "reference/answer-page.md" },
  "research-briefs": { skill: "kages-page-forms", path: "reference/research-brief.md" },
  "field-guides": { skill: "kages-page-forms", path: "reference/field-guide.md" },
  "slide-decks": { skill: "kages-page-forms", path: "reference/slide-deck.md" },
  "decision-guide": { skill: "kages-page-forms", path: "reference/decision-guide.md" },
  "visual-review": { skill: "kages-review", path: "SKILL.md" },
  "design-systems": { skill: "kages-design-systems", path: "SKILL.md" },
};

/** Every name that shipped before the six-skill layout, and where its content lives now. get_authoring_guide
 *  still answers to these for one release; `kages install` removes their directories. */
export const RENAMED: Record<string, Home> = {
  ...Object.fromEntries(Object.keys(systems).map((id) => [`kages-${id}`, { skill: "kages" as const, path: `reference/systems/${id}.md` }])),
  "kages-login": { skill: "kages", path: "reference/login.md" },
  "kages-kage-design": DEV_HOMES["kage-design"],
  "kages-artifact-design": DEV_HOMES["artifact-design"],
  "kages-artifact-art-direction": DEV_HOMES["artifact-art-direction"],
  "kages-coherent-presentation": DEV_HOMES["coherent-presentation"],
  "kages-diagram-authoring": DEV_HOMES["diagram-authoring"],
  "kages-kage-diagramming": DEV_HOMES["kage-diagramming"],
  "kages-graph-interaction-levels": DEV_HOMES["graph-interaction-levels"],
  "kages-report": DEV_HOMES["report-kages"],
  "kages-answer-pages": DEV_HOMES["answer-pages"],
  "kages-research-briefs": DEV_HOMES["research-briefs"],
  "kages-field-guides": DEV_HOMES["field-guides"],
  "kages-slide-decks": DEV_HOMES["slide-decks"],
  "kages-decision-guide": DEV_HOMES["decision-guide"],
  "kages-visual-review": DEV_HOMES["visual-review"],
  ...Object.fromEntries(CONVERT_SOURCES.map((s) => [s.old, { skill: "kages-convert" as const, path: `reference/${s.file}.md` }])),
};

const where = (h: Home) => (h.path === "SKILL.md" ? h.skill : `${h.skill}/${h.path}`);
const NAMES = new Map<string, string>([...Object.entries(DEV_HOMES), ...Object.entries(RENAMED)].map(([k, h]) => [k, where(h)]));

/** Rewrites backticked developer names (`report-kages`) and any pre-merge kages-* name to its new home.
 *  Bare developer names are left alone: "Claude's artifact-design skill" names Claude's own skill. */
function rename(text: string): string {
  return text
    .replace(/`([a-z][a-z-]*)`/g, (m, name: string) => (NAMES.has(name) ? "`" + NAMES.get(name) + "`" : m))
    .replace(/\bkages-[a-z]+(?:-[a-z]+)*\b/g, (name) => NAMES.get(name) ?? name);
}

const skillMd = (name: string, description: string, text: string) => `---\nname: ${name}\ndescription: ${yamlStr(description)}\n---\n\n${text.trim()}\n`;
const retitle = (text: string, title: string) => text.replace(/^# .*$/m, `# ${title}`);
const stripFrontmatter = (md: string) => md.replace(/^---\n[\s\S]*?\n---\n+/, "");

const referencesSection = (refs: [string, string][]) => `\n\n## References in this skill\n\nOpen only the one the task needs.\n\n${refs.map(([path, when]) => `- [${path}](${path}): ${when}`).join("\n")}\n`;

const DESCRIPTIONS: Record<Exclude<ShippedName, "kages">, string> = {
  "kages-design": "Decide how a Kage looks and reads: the Kage contract, treatment, type and colour from the system, palettes and data colours, copy and naming. Use before creating or restyling any Kage, once the kages skill is loaded.",
  "kages-design-systems": "Build or update a design system (brand book, tokens, roles) from a codebase, token file or design doc, import it and check its contrast. Use when the user asks for a brand or design system, or wants Kages to look like an existing product.",
  "kages-visuals": "Pick and draw the right figure in a Kage (boundary diagram by default; scene, chart, timeline, stepper) with real labels, layout and the right level of interactivity. Use before adding any diagram, chart or illustration.",
  "kages-page-forms": "Starting shapes for a whole page: report, answer page, research brief, decision guide, field guide and slide deck, each with its own rules. Use when deciding what kind of page a Kage should be.",
  "kages-convert": "Turn an existing source into a Kage without losing content: Markdown, CSV/JSON/spreadsheets, PDF/DOCX/text or a webpage. Use when the user supplies a file, export or URL to convert.",
  "kages-review": "Render a Kage to PNG with kages screenshot or render_kage and act on its checks: failed blocks, sideways scroll, broken images, console errors, tiny chart text. Use before handing off any Kage.",
};

function design(): Record<string, string> {
  const refs: [string, string, string][] = [
    ["reference/artifact-design.md", "artifact-design", "the same principles in Claude artifact terms, Claude's original skill unabridged, and exporting a Kage as a Claude artifact"],
    ["reference/art-direction.md", "artifact-art-direction", "expressive palettes, interactive diagrams and visual starters"],
    ["reference/coherent-presentation.md", "coherent-presentation", "canvas personalities, shared chart framing and stable data colours for analytical pages"],
  ];
  return {
    "SKILL.md": skillMd("kages-design", DESCRIPTIONS["kages-design"], retitle(rename(body("kage-design")), "Kages design") + referencesSection(refs.map(([p, , when]) => [p, when]))),
    ...Object.fromEntries(refs.map(([path, source]) => [path, rename(body(source))])),
  };
}

function visuals(): Record<string, string> {
  const refs: [string, string][] = [
    ["reference/diagramming.md", "drawing a diagram well: what to draw, labelled arrows, a shared grid, sizing, captions and centring"],
    ["reference/interaction-levels.md", "static, interactive or explore, and how block version pins work"],
  ];
  return {
    "SKILL.md": skillMd("kages-visuals", DESCRIPTIONS["kages-visuals"], retitle(rename(body("diagram-authoring")), "Kages visuals") + referencesSection(refs)),
    "reference/diagramming.md": rename(body("kage-diagramming")),
    "reference/interaction-levels.md": rename(body("graph-interaction-levels")),
  };
}

function pageForms(): Record<string, string> {
  const rows: [string, string, string, string][] = [
    ["Read a status, analysis, review or post-mortem", "Report (the default)", "report-kages", "reference/report.md"],
    ["Get one question answered or one decision supported", "Answer page", "answer-pages", "reference/answer-page.md"],
    ["Be convinced by a long, sourced case", "Research brief", "research-briefs", "reference/research-brief.md"],
    ["Explore a technical choice with a calculator and a recommendation", "Decision guide", "decision-guide", "reference/decision-guide.md"],
    ["Revisit a handbook by chapter and search it", "Field guide", "field-guides", "reference/field-guide.md"],
    ["Watch it presented one slide at a time", "Slide deck", "slide-decks", "reference/slide-deck.md"],
  ];
  // No example column: each form's reference carries its rules, and an agent handed a finished document
  // copies its content and layout instead of following them (owner review of agent-built Kages, 2026-12).
  const table = rows.map(([job, form, , path]) => `| ${job} | ${form} | [${path}](${path}) |`).join("\n");
  const entry = `# Kages page forms

A form is the starting shape of a whole page: what goes first, where evidence sits, and how alive the page is. Pick the form from the reader's job, read only its reference and follow its rules, then author with the \`kages\` skill and check with \`kages-review\`. When unsure, it is a report.

| The reader wants to | Form | Reference |
| --- | --- | --- |
${table}

Make a page only when asked for a page or a write-up; a chat answer, a one-liner or raw command output gets no Kage.

Without local files, call get_authoring_guide with name:"kages-page-forms" and the reference's path.
`;
  const ref = (source: string) => rename(body(source));
  return {
    "SKILL.md": skillMd("kages-page-forms", DESCRIPTIONS["kages-page-forms"], entry),
    ...Object.fromEntries(rows.filter(([, , s]) => s !== "decision-guide").map(([, , source, path]) => [path, ref(source)])),
    "reference/decision-guide.md": rename(stripFrontmatter(decisionSkillMd())),
  };
}

function convert(): Record<string, string> {
  const table = CONVERT_SOURCES.map((s) => `| ${s.source} | [reference/${s.file}.md](reference/${s.file}.md) |`).join("\n");
  const entry = `# Converting a source into a Kage

The procedure is the same for every source; only reading the source differs. Follow the steps below, and in the middle open the one reference for your source type.

${CONVERT_START}
## Read the source

| Source | Reference |
| --- | --- |
${table}

${CONVERT_FINISH}`;
  return {
    "SKILL.md": skillMd("kages-convert", DESCRIPTIONS["kages-convert"], rename(entry)),
    ...Object.fromEntries(CONVERT_SOURCES.map((s) => [`reference/${s.file}.md`, rename(s.body)])),
  };
}

// Its references ship whole: build-form-skills packs each as "design-systems/reference/<file>".
const designSystems = () => ({
  "SKILL.md": skillMd("kages-design-systems", DESCRIPTIONS["kages-design-systems"], rename(body("design-systems"))),
  ...Object.fromEntries([...forms.keys()].filter((k) => k.startsWith("design-systems/")).map((k) => [k.slice("design-systems/".length), rename(body(k))])),
});

const review = () => ({ "SKILL.md": skillMd("kages-review", DESCRIPTIONS["kages-review"], retitle(rename(body("visual-review")), "Kages review")) });

const descriptionOf = (md: string) => {
  const line = /^description: (.*)$/m.exec(md)![1];
  return line.startsWith('"') ? (JSON.parse(line) as string) : line;
};

/** The seven skills, each as path → content relative to its own directory. `shellEscape` keeps Claude Code's
 *  `! <command>` hint out of the copies for other harnesses. */
// Pure and costly (every example, catalog and card), and MCP asks for it on each guide lookup: build once per wording.
const built = new Map<boolean, ShippedSkill[]>();
export function shippedSkills(o: { shellEscape?: boolean } = { shellEscape: true }): ShippedSkill[] {
  const key = o.shellEscape ?? true;
  if (!built.has(key)) built.set(key, buildSkills(key));
  return built.get(key)!;
}

function buildSkills(shellEscape: boolean): ShippedSkill[] {
  const kages = kagesSkillFiles({ shellEscape });
  const files: Record<ShippedName, Record<string, string>> = { kages, "kages-design": design(), "kages-design-systems": designSystems(), "kages-visuals": visuals(), "kages-page-forms": pageForms(), "kages-convert": convert(), "kages-review": review() };
  return SHIPPED.map((name) => ({ name, description: name === "kages" ? descriptionOf(kages["SKILL.md"]) : DESCRIPTIONS[name], files: files[name] }));
}

/** All seven as one tree keyed `<skill>/<path>`, the shape of a plugin's skills/ directory. */
export const skillTree = (skills: ShippedSkill[]): Record<string, string> =>
  Object.fromEntries(skills.flatMap((s) => Object.entries(s.files).map(([p, c]) => [`${s.name}/${p}`, c])));

/** Relative Markdown links that point at no file in `tree`, as "from → target". Web links and anchors are skipped. */
export function brokenLinks(tree: Record<string, string>): string[] {
  const out: string[] = [];
  for (const [from, text] of Object.entries(tree)) {
    if (!from.endsWith(".md")) continue;
    for (const m of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      const target = m[1].split("#")[0];
      if (!target || /^[a-z]+:/i.test(target)) continue;
      const parts = from.split("/").slice(0, -1);
      for (const seg of target.split("/")) if (seg === "..") parts.pop(); else if (seg !== ".") parts.push(seg);
      if (!(parts.join("/") in tree)) out.push(`${from} → ${parts.join("/")}`);
    }
  }
  return out;
}

export interface NamedGuide { name: string; description: string; markdown: string; files: Record<string, string>; movedTo?: string }

/** Everything get_authoring_guide, MCP prompts and MCP resources answer to by name: the six task skills (the
 *  entry skill is served per system instead) and, for one release, every pre-merge name. An old name returns its
 *  new file behind a one-line notice saying where it moved. */
let guides: NamedGuide[] | undefined;
export function namedGuides(): NamedGuide[] {
  return (guides ??= buildGuides());
}

function buildGuides(): NamedGuide[] {
  const skills = shippedSkills({ shellEscape: false });
  const byName = new Map(skills.map((s) => [s.name, s]));
  const current = skills.filter((s) => s.name !== "kages").map((s) => ({ name: s.name, description: s.description, markdown: s.files["SKILL.md"], files: s.files }));
  const aliases = Object.entries(RENAMED).map(([old, home]) => {
    const markdown = `> Renamed: \`${old}\` is now \`${where(home)}\` in the \`${home.skill}\` skill. The old name works until the next release.\n\n${byName.get(home.skill)!.files[home.path]}`;
    return { name: old, description: `Renamed to ${where(home)}.`, markdown, files: { "SKILL.md": markdown }, movedTo: where(home) };
  });
  return [...current, ...aliases];
}

/** The compact index get_context preloads: current names only, never the aliases. */
export const guideIndex = () => namedGuides().filter((g) => !g.movedTo).map(({ name, description }) => ({ name, description }));
