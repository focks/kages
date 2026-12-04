import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readConfig } from "./config.ts";

test("a CLI signed in against the retired app.getkages.com talks to the apex", () => {
  const home = mkdtempSync(join(tmpdir(), "kages-config-"));
  const prev = process.env.KAGES_CONFIG_HOME;
  process.env.KAGES_CONFIG_HOME = home;
  try {
    writeFileSync(join(home, "config.json"), JSON.stringify({ apiUrl: "https://app.getkages.com", anonKey: "k" }));
    assert.deepEqual(readConfig(), { apiUrl: "https://getkages.com", anonKey: "k" });
    writeFileSync(join(home, "config.json"), JSON.stringify({ apiUrl: "https://kages.example.org" }));
    assert.equal(readConfig().apiUrl, "https://kages.example.org");
  } finally {
    if (prev === undefined) delete process.env.KAGES_CONFIG_HOME; else process.env.KAGES_CONFIG_HOME = prev;
  }
});
