// The parity benchmark is fixed data: every brief names its synthetic source,
// required roles and outcomes, and the reference role catalog must cover them.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { contracts } from "../../engine/data.ts";
import { KageSession } from "../../engine/session.ts";
import { validate } from "../../engine/validate.ts";
import { runCli } from "../cli.ts";

const dir = fileURLToPath(new URL(".", import.meta.url));
const file = JSON.parse(readFileSync(join(dir, "briefs.json"), "utf8"));
const roles = new Set(Object.values(contracts).filter((c: any) => c && c.system === "core").map((c: any) => c.role));

test("parity briefs cover the six documented Claude artifact patterns with synthetic data", () => {
  assert.equal(file.version, 1);
  assert.equal(file.briefs.length, 6);
  assert.equal(new Set(file.briefs.map((b: any) => b.id)).size, 6);
  assert.match(file.reference.docs, /^https:\/\/code\.claude\.com\/docs\/en\/artifacts$/);
  for (const brief of file.briefs) {
    for (const key of ["id", "title", "prompt", "task", "data", "outcomes"]) assert.ok(brief[key], `${brief.id} missing ${key}`);
    assert.ok(Array.isArray(brief.requiredBlocks) && brief.requiredBlocks.length > 0, brief.id + " needs required blocks");
    assert.ok(existsSync(join(dir, brief.data)), brief.id + " data missing");
    assert.match(readFileSync(join(dir, brief.data), "utf8"), /illustrative|synthetic|@@|src\/limiter|Workspace settings/i, brief.id + " data should identify itself as illustrative");
  }
});

test("parity briefs only require roles the design system currently provides", () => {
  for (const brief of file.briefs) for (const role of brief.requiredBlocks) assert.ok(roles.has(role), `${brief.id} requires missing role ${role}`);
});

test("every authored parity candidate validates and lints clean", async () => {
  const candidatesDir = join(dir, "candidates");
  const files = readdirSync(candidatesDir).filter((f) => f.endsWith(".kage.json"));
  assert.ok(files.length >= 6, "all six briefs should have a candidate");
  for (const f of files) {
    const candidate = join(candidatesDir, f);
    const validate = await runCli(["validate", candidate]);
    assert.equal(validate.code, 0, f + "\n" + validate.out + validate.err);
    const lint = await runCli(["lint", candidate, "--tier", "3"]);
    assert.equal(lint.code, 0, f + "\n" + lint.out + lint.err);
  }
});

test("parity candidates wire their primary interaction and reset/update outcomes", () => {
  const read = (id: string) => JSON.parse(readFileSync(join(dir, "candidates", id + ".kage.json"), "utf8"));

  const triage = new KageSession(read("triage-board"));
  const moved = (triage.getState().board as any[]).map((card) => card.id === "i-142" ? { ...card, column: "next" } : card);
  triage.dispatch("board", "move", { id: "i-142", from: "now", to: "next", cards: moved });
  assert.match(String(triage.read("prompt")?.text), /- \[next\] i-142 Fix null guard in export/);

  const easing = new KageSession(read("easing-playground"));
  easing.dispatch("sx1", "change", { value: 0.42 });
  assert.match(String(easing.read("readout")?.code), /cubic-bezier\(0\.42, 0\.1, 0\.25, 1\)/);
  easing.dispatch("reset", "click", {});
  assert.match(String(easing.read("readout")?.code), /cubic-bezier\(0\.25, 0\.1, 0\.25, 1\)/);

  const release = new KageSession(read("release-checklist"));
  assert.equal(release.read("done-count")?.value, 2);
  release.dispatch("c-notify", "change", { checked: true });
  assert.equal(release.read("done-count")?.value, 3);
});

test("download actions validate required fields and mime shape; the dashboard export is wired", () => {
  const base = {
    kages: "1.0", id: "d", title: "D", system: "core@1", root: "root",
    blocks: { root: { type: "button", props: { label: "Export" }, on: { click: [{ do: "download", filename: "x.csv", mime: "text/csv", content: "a,b" }] } } },
  };
  assert.equal(validate(base as any).ok, true);
  const missing = structuredClone(base) as any;
  delete missing.blocks.root.on.click[0].filename;
  assert.ok(validate(missing).errors.some((e) => e.code === "missing-field"));
  const badMime = structuredClone(base) as any;
  badMime.blocks.root.on.click[0].mime = "not-a-mime";
  assert.ok(validate(badMime).errors.some((e) => e.code === "bad-mime"));

  const dashboard = JSON.parse(readFileSync(join(dir, "candidates", "deploy-failures-dashboard.kage.json"), "utf8"));
  assert.equal(validate(dashboard).ok, true);
  const exportButton = Object.values(dashboard.blocks).find((b: any) => b.type === "button" && b.on?.click?.[0]?.do === "download") as any;
  assert.ok(exportButton, "dashboard has a download button");
  assert.equal(exportButton.on.click[0].content.$data, "csv");

  const session = new KageSession(dashboard);
  session.dispatch("export", "click", {});
  assert.equal(session.getState().lastDownload, null, "headless preview never saves a file");
});

test("connector actions validate required fields; dashboard refresh is wired with sample fallback", () => {
  const base = {
    kages: "1.0", id: "c", title: "C", system: "core@1", root: "root",
    state: { rows: [], outcome: {} },
    blocks: { root: { type: "source-status", props: { label: "Source", refreshable: true }, on: { refresh: [{ do: "connector", connector: "deployments", tool: "list_failures", into: "rows", statusInto: "outcome", mock: [1] }] } } },
  };
  assert.equal(validate(base as any).ok, true);
  const missing = structuredClone(base) as any;
  delete missing.blocks.root.on.refresh[0].tool;
  assert.ok(validate(missing).errors.some((e) => e.code === "missing-field"));

  const dashboard = JSON.parse(readFileSync(join(dir, "candidates", "deploy-failures-dashboard.kage.json"), "utf8"));
  const refresh = dashboard.blocks.status.on.refresh[0];
  assert.equal(refresh.do, "connector");
  assert.equal(refresh.connector, "deployments");
  assert.equal(refresh.tool, "list_failures");
  assert.ok(Array.isArray(refresh.mock) && refresh.mock.length === 6, "sample fallback rows are bundled");
  const session = new KageSession(dashboard);
  session.dispatch("status", "refresh", {});
  assert.equal((session.getState().rows as any[]).length, 6, "headless preview settles with the sample fallback");
});
