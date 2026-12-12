# Kages — agent guide

An artifactory for agents: any agent, on any model or protocol, creates
versioned interactive artifacts by assembling **blocks** from a **design
system** against published **contracts**. Agents never write HTML. The one exception is the `html` block, an escape
hatch for pasted rich text whose markup is sanitized to an allowlist and
rendered as plain elements, never executed (see `free-flow-composition`).

This repo is **AI-native**: every load-bearing pattern and convention lives as a
skill under `.claude/skills/` or `.codex/skills/`. The open-source readiness and
deployment boundary skills are maintained in `.codex/skills/`; their matching
`.claude/skills/` entrypoints refer to that shared source. Read the relevant
skill before touching code — the pattern is captured so you inherit it instead
of rediscovering it. When you find a new reusable pattern, add it as a skill.

## Start here

### Authoring (shipped)

Agents outside this repo get seven skills (`npm run build:plugins`, `kages install`), composed by
`src/packs/shipped-skills.ts`. Edit the source skill in the right-hand column, then run
`npm run build:form-skills && npm run build:plugins`; never edit `plugins/**/skills`.

| Shipped skill | What it covers | Source skills (edit these) |
| --- | --- | --- |
| `kages` | Entry point: sign-in, choosing a design system (incl. the workspace's brand design systems), authoring rules, catalog, examples. | `src/packs/packs.ts`, `src/packs/login-skill.ts` (generated, no skill dir) |
| `kages-design` | How a Kage looks and reads: the Kage contract, treatment, palettes, data colours, copy. | `kage-design` (entry), `artifact-design`, `artifact-art-direction`, `coherent-presentation` |
| `kages-design-systems` | Building or updating a brand design system from a codebase, token file or design doc: tokens.json, README brand book, roles, import, contrast check. | `design-systems` (with `reference/`) |
| `kages-visuals` | Choosing and drawing diagrams, charts and scenes; how interactive each is; version pins. | `diagram-authoring` (entry), `kage-diagramming`, `graph-interaction-levels` |
| `kages-page-forms` | Whole-page shapes, one reference each. | `report-kages`, `answer-pages`, `research-briefs`, `field-guides`, `slide-decks`, `src/packs/decision-skill.ts` |
| `kages-convert` | Markdown, data, documents and webpages into a Kage. | `src/packs/convert-skill.ts` |
| `kages-review` | Render to PNG with checks (`kages screenshot`, MCP `render_kage`), the /render page. | `visual-review` |

### Contributing

| Skill | When |
| --- | --- |
| [`kages-open-source-readiness`](.codex/skills/kages-open-source-readiness/SKILL.md) | Reviewing public-release readiness or changing contributor setup, packaging, release checks, or repository publication hygiene. |
| [`kages-deployment-boundaries`](.codex/skills/kages-deployment-boundaries/SKILL.md) | Changing self-hosting, deployment configuration or docs, hosted-service defaults, or the boundary between reusable source and private operations. |
| `kages-architecture` | Before changing engine, store, adapters, or runtime — the layer map, the oracle-as-truth rule, the golden-test pattern, the invariants. |
| `how-to-extend-kages` | Adding a design system, component/role override, or protocol adapter. |
| `free-flow-composition` | Artifact layouts, content blocks, or agent authoring guidance — additive oracle compilation and responsive composition. |
| `comment-doctrine` | Writing or editing any code. Comment the *why* and the *failure mode*, never the *what*. |
| `dashboard-over-adapters` | Building or changing any page that reads/writes Kages — UI talks to the store only through `/api/<op>`. |
| `expressive-artifacts` | Changing repeats, computations, reusable compositions, visual blocks, or generation envelopes. |
| `discussion-comments` | Threaded comments, votes, pinned point comments and comment mode; `src/collab/comments.ts` and `src/components/dashboard/comments`. |
| `public-gallery` | Public gallery discovery, explicit publication, cross-workspace votes and snapshot projections. |
| `persistence-backends` | Changing how workspaces persist: Postgres/Supabase/in-memory, CAS writes, `db:setup`. |
| `slide-decks` | Whole-Kage slides and the legacy deck block: static frames, fixed stage, presenter mode, authoring and export. |
| `rich-artifacts` | Adding or changing a chart, disclosure, overlay or other rich block in `src/design-system/rich*.js`. |
| `kages-cli` | Adding or changing a `kages` CLI command, or the file-backed workspace store. |
| `testing-conventions` | Adding a test or a testable module (node --test, native TS, injected clocks). |
| `kages-app-design-system` | Before adding or changing any UI: tokens, type, states, the Kage boundary. |
| `workspace-designs` | Workspace colour/type/radius designs: the closed token shape, per-version pinning, the default, the editor. |
| `kages-distribution` | Packaging: the single-file CLI bundle, `kages install`, and the generated Claude/Cursor/Codex plugins. |
| `kages-doctor` | Adding a drift check or changing what `kages doctor --fix` repairs. |
| `kages-hooks` | The edit hook (`kages hook`), its installer, and adding a harness adapter. |
| `workspace-brief` | The workspace brief record, its ops and Markdown codec. |
| `shadcn-conventions` | Base UI (not Radix) shadcn gotchas before editing UI components. |
| `agent-onboarding` | First-run setup, authentication guidance and skill discovery for agents. |
| `artifact-sandbox` | Opaque artifact frames, immutable runtime assets, host integration. |

## Default authoring format

For a general Kage, start with `review-brief`: a plain reading page with a verdict,
useful facts, findings beside evidence and fixes, a next action, verified checks,
an ordered work list and an evidence-limits footer. Read `report-kages` first.
Use the five-entry curated examples index; choose a specialized shape only when
the reader’s task requires it. Preserve existing artifacts and load advanced
capability examples only on demand.

## Layout

```
oracle/            functional requirements, BDD/Gherkin — the acceptance criteria
originals/         the reference implementation (the oracle); gitignored, source of truth when present
reference/         tracked snapshot of the pristine oracle — build:ds falls back to it, so originals/ is optional
src/engine/        pure shared engine: resolve · evaluate · validate · describe · catalog · generation · session
src/engine/data/   registry data extracted from the reference (generated)
src/engine/__fixtures__/  fixtures + golden outputs captured from the reference
src/runtime/       React renderer (@kages/runtime) + DS-bundle loader — drives the trusted bundle with the engine
src/design-system/ additive portable components/styles compiled into the reference oracle
src/store/         artifactory: immutable signed versions, provenance, lifecycle, RBAC, search, events, quotas
src/collab/        RFC6902 patch · block-level three-way merge · claims/leases · comments
src/adapters/      one operation table → REST · MCP tools · A2A card · OpenAPI (all generated)
src/cli/           the `kages` CLI: toolsets over the operation table + a file-backed workspace store
bin/kages.mjs      CLI entry (package.json `bin`)
src/packs/         skill packs per system (SKILL.md/AGENTS.md/llms.txt/catalog), generated from the registry
src/host/          the host bridge: gated capabilities (storage/ask/agent/connector/fetch/viewer/emit)
src/components/dashboard/  dashboard UI primitives (inline-SVG icons, state badges, system chips)
src/app/           Next.js app: / (landing), /kages (dashboard; agents create, the app views and shares), /api/[op], /api/openapi.json, /.well-known/agent-card.json
public/ds/         served design-system bundle assets (bundle.js/css, tokens, fixture)
scripts/           extract-data.mjs, golden.mjs — regenerate data + goldens from originals/
```

## Status

The oracle features are implemented and tested (`npm test` covers engine,
compositions, design-system rendering, CLI, store and collaboration).
Milestones 1–9 of the build plan are complete: engine (golden-faithful to the
oracle), runtime (headless + React, System Swap), store + collab, adapters +
packs, host bridge + viewer, plus the `kages` CLI with a persistent
local workspace.

## Commands

- `npm test` — engine + CLI tests (`node --test`, native TS, no framework)
- `node bin/kages.mjs help` (or `npx kages`) — the CLI; `kages validate <file>` works offline
- `npm run typecheck` — `tsc --noEmit`
- `npm run dev` / `npm run build` — Next.js
- `npm run db:setup` — create the local Postgres database and tables for `DATABASE_URL`

## The two rules that never bend

1. **The oracle wins.** `originals/` is the source of truth; port its behaviour
   and keep its fixtures passing (`ops-console` → 0/0/portable in all three
   systems; the broken doc → exactly 6 errors + 1 warning). Add a golden before
   adding engine behaviour.
2. **The engine stays pure.** `src/engine/` depends on nothing below it. A Kage
   is untrusted data: validated, never executed; no expression reaches `window`
   or prototypes.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
