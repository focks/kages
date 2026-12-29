// Run the fixed Claude-parity briefs against candidate Kages. Deterministic
// checks only: validation, lint and required catalog roles. Human scoring is
// recorded separately in docs/parity.md.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : fallback; };
const has = (name) => args.includes(name);

const briefsPath = resolve(root, flag("--briefs", "src/test-support/parity/briefs.json"));
const candidateDir = resolve(root, flag("--candidates", "src/test-support/parity/candidates"));
const outPath = flag("--out", null);
const only = flag("--brief", null);
const asJson = has("--json");
const requireAll = has("--require-all");

const briefsFile = JSON.parse(readFileSync(briefsPath, "utf8"));
const contracts = JSON.parse(readFileSync(join(root, "src/engine/data/contracts.json"), "utf8"));
const roles = new Set(Object.values(contracts).filter((c) => c && c.system === "core").map((c) => c.role));

function runCli(argv) {
  const r = spawnSync(process.execPath, [join(root, "bin/kages.mjs"), ...argv], { cwd: root, encoding: "utf8", timeout: 60000 });
  return { status: r.status ?? 1, output: ((r.stdout || "") + (r.stderr || "")).trim() };
}

const results = [];
for (const brief of briefsFile.briefs) {
  if (only && brief.id !== only) continue;
  const missingRoles = (brief.requiredBlocks || []).filter((role) => !roles.has(role));
  const file = join(candidateDir, brief.id + ".kage.json");
  const base = { id: brief.id, title: brief.title, file: existsSync(file) ? file : null, requiredBlocks: brief.requiredBlocks || [], missingRoles };
  if (missingRoles.length) {
    results.push({ ...base, status: "blocked", validation: null, lint: null, missingBlocks: brief.requiredBlocks.filter((r) => !roles.has(r)), gaps: missingRoles.map((r) => "catalog-missing:" + r) });
    continue;
  }
  if (!existsSync(file)) {
    results.push({ ...base, status: "pending", validation: null, lint: null, missingBlocks: [], gaps: ["candidate-not-authored"] });
    continue;
  }
  let doc;
  try { doc = JSON.parse(readFileSync(file, "utf8")); } catch (e) {
    results.push({ ...base, status: "fail", validation: null, lint: null, missingBlocks: [], gaps: ["invalid-json:" + e.message] });
    continue;
  }
  const present = new Set(Object.values(doc.blocks || {}).map((b) => b && b.type));
  const missingInDoc = brief.requiredBlocks.filter((role) => !present.has(role));
  const validation = runCli(["validate", file]);
  const lint = runCli(["lint", file, "--tier", "3"]);
  const gaps = [];
  if (validation.status !== 0) gaps.push("validation-failed");
  if (lint.status !== 0) gaps.push("lint-failed");
  for (const role of missingInDoc) gaps.push("missing-block-in-doc:" + role);
  results.push({ ...base, status: gaps.length ? "fail" : "pass", validation: { ok: validation.status === 0, output: validation.output }, lint: { ok: lint.status === 0, output: lint.output }, missingBlocks: missingInDoc, gaps });
}

const summary = { total: results.length, pass: results.filter((r) => r.status === "pass").length, fail: results.filter((r) => r.status === "fail").length, pending: results.filter((r) => r.status === "pending").length, blocked: results.filter((r) => r.status === "blocked").length };
const report = { parity: "claude-html-artifacts", version: briefsFile.version, reference: briefsFile.reference, summary, results };
if (outPath) {
  const dest = resolve(root, outPath);
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, JSON.stringify(report, null, 2) + "\n");
}
if (asJson) console.log(JSON.stringify(report, null, 2));
else {
  console.log("Claude HTML artifact parity — deterministic checks (human scoring lives in docs/parity.md)");
  for (const r of results) console.log(`${r.status.padEnd(7)} ${r.id.padEnd(32)} ${r.gaps.length ? r.gaps.join(", ") : "ok"}`);
  console.log(`\n${summary.pass} pass · ${summary.fail} fail · ${summary.pending} pending · ${summary.blocked} blocked (${summary.total} briefs)`);
}
if (requireAll && (summary.fail || summary.pending || summary.blocked)) process.exit(1);
