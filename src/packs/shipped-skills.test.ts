// The seven shipped skills are only useful if every path an agent is handed resolves: a link in a
// SKILL.md, a reference the MCP server lists, an old skill name an agent remembers. These tests
// walk all of them, so a renamed or dropped file fails here instead of in someone's session.
import { test } from "node:test";
import assert from "node:assert/strict";
import { SHIPPED, RENAMED, shippedSkills, brokenLinks, skillTree } from "./shipped-skills.ts";
import { generatePlugins } from "../plugin/generate.ts";
import { filesFor } from "../install/files.ts";
import { dispatch } from "../adapters/operations.ts";
import { MCP_INSTRUCTIONS } from "../adapters/onboarding.ts";
import { Store } from "../store/store.ts";
import { systems } from "../engine/data.ts";

const exec = (name: string, args: Record<string, unknown>) => dispatch({ store: new Store({ workspace: "test" }), author: { principal: "anon" } }, name, args);
const dirsUnder = (paths: string[], root: string) => [...new Set(paths.filter((p) => p.startsWith(root)).map((p) => p.slice(root.length).split("/")[0]))].sort();
// Tokens that look like skill names but name something else (a frontmatter key, the hook launcher, frame events).
const NOT_SKILLS = new Set(["kages-version", "kages-hook", "kages-navigate", "kages-location"]);

test("every harness and installer ships exactly the shipped skills", () => {
  const want = [...SHIPPED].sort();
  for (const t of generatePlugins().targets) assert.deepEqual(dirsUnder(Object.keys(t.files), "skills/"), want, t.id);
  for (const provider of ["claude", "codex"] as const) {
    const root = provider === "codex" ? "/p/.agents/skills/" : "/p/.claude/skills/";
    assert.deepEqual(dirsUnder(filesFor(provider, "project", { project: "/p", home: "/h" }).files.map((f) => f.path), root), want, provider);
  }
});

test("each SKILL.md is short and its description says what and when without overlap", () => {
  const skills = shippedSkills();
  for (const s of skills) {
    const lines = s.files["SKILL.md"].split("\n").length;
    assert.ok(lines < 300, `${s.name} SKILL.md is ${lines} lines`);
    assert.ok(s.description.length < 300, `${s.name} description is ${s.description.length} chars`);
    assert.match(s.description, /\bUse (when|for|before)\b/, `${s.name} description must say when`);
    assert.match(s.files["SKILL.md"], new RegExp(`^---\\nname: ${s.name}\\ndescription: `));
  }
  assert.equal(new Set(skills.map((s) => s.description)).size, skills.length);
});

test("references are one level deep and examples ship once", () => {
  const tree = skillTree(shippedSkills());
  const examples = Object.keys(tree).filter((p) => p.endsWith(".kage.json"));
  assert.ok(examples.length > 0);
  assert.ok(examples.every((p) => p.startsWith("kages/reference/examples/")), "examples live only in the kages skill");
  for (const p of Object.keys(tree)) assert.ok(p.split("/").length <= 4, `${p} is nested too deep`);
});

test("every link in every shipped skill resolves", () => {
  for (const t of generatePlugins().targets) {
    const tree = Object.fromEntries(Object.entries(t.files).filter(([p]) => p.startsWith("skills/")).map(([p, c]) => [p.slice("skills/".length), c]));
    assert.deepEqual(brokenLinks(tree), [], t.id);
  }
});

test("the link walker reports a deliberately missing file", () => {
  const tree = skillTree(shippedSkills());
  const victim = "kages/reference/authoring.md";
  assert.ok(victim in tree);
  const without = Object.fromEntries(Object.entries(tree).filter(([p]) => p !== victim));
  assert.ok(brokenLinks(without).some((b) => b.includes(victim)), "a missing reference must be reported");
});

test("every skill named in shipped text is a shipped skill", () => {
  const tree = skillTree(shippedSkills());
  const named = new Set<string>();
  for (const [p, c] of Object.entries(tree)) if (p.endsWith(".md")) for (const m of c.matchAll(/\bkages-[a-z]+(?:-[a-z]+)*\b/g)) named.add(m[0]);
  const unknown = [...named].filter((n) => !NOT_SKILLS.has(n) && !(SHIPPED as readonly string[]).includes(n));
  assert.deepEqual(unknown, []);
  for (const m of MCP_INSTRUCTIONS.matchAll(/\bkages-[a-z]+(?:-[a-z]+)*\b/g)) assert.ok((SHIPPED as readonly string[]).includes(m[0]) || m[0] in RENAMED, m[0]);
});

test("MCP resolves every path and name it hands out", () => {
  for (const system of Object.keys(systems)) {
    const root = exec("get_authoring_guide", { system });
    assert.ok(root.ok, system);
    const paths = (root.data as { paths: string[] }).paths;
    const files = Object.fromEntries(paths.map((path) => {
      const r = exec("get_authoring_guide", { system, path });
      assert.ok(r.ok, `${system}:${path}`);
      return [path, (r.data as { content: string }).content];
    }));
    assert.deepEqual(brokenLinks(files), [], system);
    const ctx = exec("get_context", { system });
    assert.ok(ctx.ok);
    const authoring = (ctx.data as { authoring: { startPath: string; conversionSkills: { name: string }[] } }).authoring;
    assert.ok(paths.includes(authoring.startPath));
    for (const { name } of authoring.conversionSkills) {
      const r = exec("get_authoring_guide", { name });
      assert.ok(r.ok, name);
      for (const path of (r.data as { paths: string[] }).paths) assert.ok(exec("get_authoring_guide", { name, path }).ok, `${name}:${path}`);
    }
  }
  assert.equal(exec("get_authoring_guide", { name: "kages-design", path: "reference/missing.md" }).ok, false);
});

test("old skill names still resolve to their new home for one release", () => {
  const skills = new Map(shippedSkills().map((s) => [s.name, s]));
  for (const [old, to] of Object.entries(RENAMED)) {
    const target = skills.get(to.skill);
    assert.ok(target && to.path in target.files, `${old} → ${to.skill}/${to.path}`);
    const r = exec("get_authoring_guide", { name: old });
    assert.ok(r.ok, old);
    assert.match((r.data as { content: string }).content, new RegExp(to.skill), `${old} says where it moved`);
  }
});
