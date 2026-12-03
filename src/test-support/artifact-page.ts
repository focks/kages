// Test only. Assembles an exported artifact page for an UNCHECKED document with
// the real artifact runtime and the real bundle.js/bundle.css, loaded exactly as
// loadArtifactAssets loads them, but without exportArtifact's precheck. Browser
// tests use it to prove the renderer's own defences on hostile input the
// production export would refuse. Production code never imports this file
// (artifact.test.ts guards that no adapter, server, CLI or app file assembles a
// page without the precheck).
import { artifactHtml } from "../export/artifact.ts";
import { loadArtifactAssets } from "../export/artifact-assets.ts";
import type { KageDoc } from "../engine/types.ts";

/** A complete HTML document, the way Claude's host would wrap the page. */
export function artifactTestPage(doc: KageDoc): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"></head><body>${artifactHtml(doc, loadArtifactAssets())}</body></html>`;
}
