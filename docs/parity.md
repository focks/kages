# Claude HTML artifact parity benchmark

Phase 7 tracks parity with Claude's artifact outcomes, not its markup: six fixed
briefs mirror the patterns in `https://code.claude.com/docs/en/artifacts`
(checked 2026-12-29). The briefs and synthetic data live in
`src/test-support/parity/`.

## Run the deterministic checks

```sh
npm run parity
# or
node scripts/parity-bench.mjs --out /tmp/opencode/parity-report.json
```

For each brief the runner reports:

- `pending` — no candidate at `src/test-support/parity/candidates/<id>.kage.json`
- `blocked` — a required block role is absent from the design-system catalog
- `fail` — invalid, lint findings or a required role missing from the document
- `pass` — valid, lint clean and uses every required block

Use `--brief <id>` for one brief and `--require-all` to exit non-zero unless all
six pass.

## Human scoring

Run the same brief prompt, synthetic data, model and revision budget against
Kages and Claude artifacts. Record outputs and scores below. Reviewers score
blind on:

1. Task completion — the reader can do the brief's job.
2. Comprehension — main takeaway is found before scrolling; evidence is beside claims.
3. Interaction — primary task, changed state and reset work by mouse and keyboard.
4. Mobile — useful first viewport at 390px, no sideways page scroll, readable labels.
5. Accessibility — contrast, focus, labels, chart data tables and text alternatives.
6. Reliability — empty/error/large cases and anonymous viewing behave.
7. Authoring cost — revisions and time to a usable result.
8. Delivery — load cost, shareability and reproducibility of the published version.

Do not claim parity from validator or screenshot cleanliness alone.

## Baseline — 2026-12-29 (initial Phase 7 start)

Deterministic run after adding the declarative `diff` and `copy` blocks
(`src/design-system/parity.js`), with one candidate per brief in
`src/test-support/parity/candidates/`:

| Brief | Deterministic status | Notes |
| --- | --- | --- |
| annotated-pr-walkthrough | pass | `diff` with file header, hunks and margin notes |
| deploy-failures-dashboard | pass | Sample-data dashboard; live connector flow is still W2 |
| layout-options | pass | Four option cards with explicit tradeoffs |
| easing-playground | pass | Sliders + reset update the visible CSS expression; live animation preview is still a gap |
| triage-board | pass | Kanban state feeds the `copy` block's prompt text |
| release-checklist | pass | Checklist count and source-status/blocked timeline |

Six of six briefs pass the deterministic checks (`npm run parity`). Headless
session tests confirm the triage move updates the copy text, slider changes and
reset update the easing expression, and checklist ticks update the count.

Rendered 2026-12-29 with `kages screenshot --width 390,1200` against a local dev
server: all six candidates reported no layout problems at phone and desktop
widths; light mode reviewed for all six, dark mode reviewed for annotated PR,
triage board and easing playground. Fixed one mobile issue found visually
(easing expression now wraps instead of clipping). Human blind scoring has not
run yet.

W1/W2 follow-through (2026-12-29):

- `motion-preview` block replays a live cubic-bezier motion preview as bound
  slider values change, exposes the current expression and a Replay button, and
  skips autoplay under reduced motion.
- `connector` action calls a host-provided connector provider behind the viewer
  approval gate, with tool allowlist, bounds, timeout and rate limit; the host
  shows an Allow/Decline dialog in its own chrome. Denied/failed calls fall back
  to the authored `mock` with sample provenance via the existing status model.
- The deploy dashboard candidate now refreshes its table through the
  `deployments` connector with a bundled sample fallback.
- Browser parity check (`src/runtime/parity-browser.test.ts`, requires
  `KAGES_TEST_URL` and Chrome) proves board move → copy text, clipboard result
  or fallback status, CSV download saving and status update, connector refresh
  fallback, and easing replay without console errors.
- Host-gated `download` supports inert text exports (CSV, Markdown, plain text,
  JSON) with allowlisted MIME, plain basename, extension match, size cap, rate
  limit and `into`/`pendingInto` reporting. Deploy dashboard re-rendered clean at
  390/1200 light and dark after adding the download control.
