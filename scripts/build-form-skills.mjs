// Packs the authoring-form skills from .claude/skills into src/packs/form-skills.json,
// because the single-file CLI cannot read this repo at runtime. A test fails when the
// two differ, so an edit to a skill cannot silently miss the agents outside this repo.
// Bodies are packed as written; src/packs/shipped-skills.ts decides which shipped skill
// each one lands in and rewrites the names it uses for its siblings.
import { readFileSync, writeFileSync } from "node:fs";

const SOURCES = ["report-kages", "answer-pages", "research-briefs", "graph-interaction-levels", "diagram-authoring", "visual-review", "coherent-presentation", "field-guides", "artifact-art-direction", "artifact-design", "kage-design", "kage-diagramming", "slide-decks", "design-systems"];
// Reference files shipped whole beside a source's SKILL.md, packed as "<source>/reference/<file>".
const REFERENCES = { "design-systems": ["tokens-grammar.md", "brand-book-template.md", "aalo-walkthrough.md"] };
// Shipped files must not name a machine; the plugin test enforces it.
const scrub = (text) => text.replace(/https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/g, "<your app url>").replace(/\blocalhost(:\d+)?/g, "your app");

export function formSkills(root = ".") {
  const skills = SOURCES.map((source) => {
    let raw = readFileSync(`${root}/.claude/skills/${source}/SKILL.md`, "utf8");
    // artifact-design keeps Claude's own skill text beside the Kages mapping, so an agent gets the original too.
    if (source === "artifact-design") raw += "\n## Appendix: Claude's artifact-design skill, unabridged\n\nThe guidance above applies it to Kages. Below is the skill Claude itself provides for HTML artifacts, unchanged, so every principle can be read at source. Where it speaks of HTML, CSS, CSP, `<title>` or the Artifact tool, translate it as above: a Kage is built from blocks, designs and a brief, and `export_kage` with `format:\"artifact\"` produces the page.\n\n" + readFileSync(`${root}/.claude/skills/${source}/reference/claude-artifact-design.md`, "utf8");
    const [, front, body] = /^---\n([\s\S]*?)\n---\n+([\s\S]*)$/.exec(raw);
    const line = /^description:\s*(.*)$/m.exec(front)[1].trim();
    const description = line.startsWith('"') ? JSON.parse(line) : line;
    return { source, description, body: scrub(body) };
  });
  const refs = Object.entries(REFERENCES).flatMap(([source, files]) => files.map((file) => ({ source: `${source}/reference/${file}`, description: "", body: scrub(readFileSync(`${root}/.claude/skills/${source}/reference/${file}`, "utf8")) })));
  return [...skills, ...refs];
}

if (import.meta.url === `file://${process.argv[1]}`) {
  writeFileSync("src/packs/form-skills.json", JSON.stringify(formSkills(), null, 1) + "\n");
}
