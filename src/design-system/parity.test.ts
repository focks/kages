// Render the served parity block against the bundle: a diff is untrusted data,
// so hostile text stays literal and annotations stay attached to their lines.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";

const window: any = { React };
runInNewContext(readFileSync(new URL("../../public/ds/bundle.js", import.meta.url), "utf8"), { window, console, Intl });
const K = window.Kages;
const render = (name: string, props: Record<string, unknown>) => renderToStaticMarkup(React.createElement(K[name], props));

test("diff: files, line kinds and annotations render as text with severity classes", () => {
  const html = render("CoreDiff", {
    label: "PR walkthrough diff",
    caption: "The guard removes the crash path; the second note flags a missing test.",
    files: [{
      path: "src/limiter.ts",
      status: "modified",
      hunks: [{
        header: "@@ -12,3 +12,4 @@",
        lines: [
          { kind: "context", old: 12, new: 12, text: "export function allow(n: number) {" },
          { kind: "del", old: 13, text: "  return n > 0;" },
          { kind: "add", new: 13, text: "  return Number.isFinite(n) && n > 0;" },
          { kind: "context", old: 14, new: 14, text: "}" },
        ],
        annotations: [
          { line: 3, text: "Rejects NaN and Infinity", severity: "warning" },
          { line: 4, text: "No boundary test added", severity: "danger" },
        ],
      }],
    }],
  });
  assert.match(html, /figcaption>.*The guard removes the crash path/s);
  assert.match(html, /kg-diff__status--modified/);
  assert.match(html, /kg-diff__line--add/);
  assert.match(html, /kg-diff__line--del/);
  assert.match(html, /Rejects NaN and Infinity/);
  assert.match(html, /kg-diff__note--warning/);
  assert.match(html, /kg-diff__note--danger/);
  assert.match(html, /aria-label="PR walkthrough diff"/);
});

test("diff: hostile source, unknown kinds and bad annotations never become markup or break", () => {
  const html = render("CoreDiff", {
    label: "Hostile",
    files: [
      { path: "<img src=x onerror=alert(1)>", hunks: [{ lines: [
        { kind: "add", text: "<script>alert(1)</script>" },
        { kind: "script", text: "kept as context" },
      ], annotations: [
        { line: 1, text: "<b>annotation</b>", severity: "nonsense" },
        { line: 99, text: "out of range" },
        { line: 1, text: 42 as unknown as string },
      ] }] },
      { path: "", hunks: [] },
    ],
  });
  assert.doesNotMatch(html, /<script|<img|<b>/);
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.match(html, /&lt;b&gt;annotation&lt;\/b&gt;/);
  assert.doesNotMatch(html, /out of range/);
  assert.match(render("CoreDiff", { label: "Empty", files: [] }), /No diff to show/);
});

test("motion-preview: renders a labeled track, replay button and current curve value", () => {
  const html = render("CoreMotionPreview", { label: "Easing preview", x1: 0.25, y1: 0.1, x2: 0.25, y2: 1, duration: 900 });
  assert.match(html, /role="img" aria-label="Easing preview"/);
  assert.match(html, /Replay motion/);
  assert.match(html, /cubic-bezier\(0\.25, 0\.1, 0\.25, 1\)/);
  assert.match(html, /prefers reduced motion/i);
  assert.doesNotMatch(html, /NaN|Infinity/);
  const clamped = render("CoreMotionPreview", { label: "Bad values", x1: 99, y1: -99, x2: NaN, y2: 99, duration: 99999 });
  assert.doesNotMatch(clamped, /NaN|Infinity/);
  assert.match(clamped, /cubic-bezier\(1, -1, 0\.25, 2\)/);
});

test("copy: a bound control keeps literal text visible, focusable and escaped", () => {
  const html = render("CoreCopy", { label: "Copy as prompt", text: "Fix <script>x</script>\n- now\n- next" });
  assert.match(html, /type="button"/);
  assert.match(html, /Copy as prompt/);
  assert.match(html, /role="status"/);
  assert.match(html, /aria-live="polite"/);
  assert.match(html, /<pre[^>]*tabindex="0"/);
  assert.match(html, /&lt;script&gt;x&lt;\/script&gt;/);
  assert.doesNotMatch(html, /<script>/);
  assert.ok(render("CoreCopy", { label: "Copy", text: "x".repeat(30000) }).length < 21000, "copy text is capped at 20,000 characters");
});
