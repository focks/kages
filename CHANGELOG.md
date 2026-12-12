# Changelog

All notable changes are recorded here, newest first. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added
- `youtube` block: a YouTube video (link, Shorts link or id) shown as a thumbnail that plays in a lightbox over the host page, or opens on YouTube where the host has no player. Design systems core 1.27.0, ledger 2.24.0, atelier 1.23.0.

## [0.4.0] - 2026-12-08

The authored `boundary-diagram` is the default figure; the auto-layout `diagram` block is kept for exploring a large graph.

- **`boundary-diagram` is the default figure** (#66). The `kages-visuals` skill teaches it for architecture, flows, pipelines, guard flows, lifecycles, sequences, data flow, navigation maps and ERDs, with a new "Draw it" section (canvas per column, grid, cards, orthogonal routing, labels, phone) and a review checklist that checks lines and crossings. Mermaid imports are redrawn as boundary-diagrams. The related design, diagramming, page-form and convert skills match. Every system's catalogue now says the same: `diagram` is explore-only. Contracts and renderers are unchanged; the design-system bundle has a new pinned version.
- Examples: architecture-explainer, reader-account-explorer, artifact-field-guide, signal-field-guide and the slides example use boundary-diagrams, with selection moved to a choice control. A new `figure-patterns` example shows a guard flow and an ERD. systems-classroom keeps `diagram` as the explore demo.

## [0.3.0] - 2026-12-08

Design systems become Kages, with a shipped skill for building them; the `html` block for pasted rich text; the `slides` Kage kind; one origin at `https://getkages.com`.

- **Design systems are Kages** (#62). A design system is a Kage of kind `design-system` with its own `/k/<id>` page, versions, sharing, comments and search. `create_kage`, `generate_kage`, `outline_to_kage` and `kages create --design` take `design`; `get_setup` and `get_context` list `designSystems`; "Make default" on its `/k` page sets the workspace default.
- **Design systems: brand book, tokens, roles** (#61). A design is a README brand book, tokens in the Claude Artifacts `tokens.json` grammar and a roles map from Kages slots to token names, with per-theme contrast checks, import/export (including DTCG) and a token card in `get_context`. Old designs render unchanged.
- **New shipped skill `kages-design-systems`** (#63): build or update a brand design system from a codebase, token file or design doc, import it and check it. The plugins now ship seven skills, and the `kages` skill tells agents to choose a design system before creating.

- **`/` is the landing page and `/kages` is the dashboard.** The landing renders for everyone; its app links read "your kages" (to `/kages`) when signed in and go to `/login` when not. `/artifacts`, `/library`, `/studio` and old `/?id=` links 308 to `/kages` with the query kept; `/landing` 308s to `/`. Sign-in, the OAuth callback, onboarding, Docs and the Gallery default to `/kages`, and a signed-out deep link keeps its query through login. Fixed: when Supabase drops the OAuth `?code=` on the site root (the callback URL is missing from its redirect allow-list), the middleware forwards it to `/auth/callback`, so the sign-in completes instead of leaving the visitor signed out on `/?code=`.
- Fixed: the landing page's "open app" links go to `/login` on the same origin. They read `NEXT_PUBLIC_APP_URL`, which pointed at `app.getkages.com`, and that host now redirects back to the landing, so signed-out visitors could not reach sign-in. The variable is no longer read.
- One origin: Kages serves everything from `https://getkages.com`. Requests to `app.getkages.com/<path>` 308-redirect to the same path on the apex (query kept), and the CLI reads a stored `https://app.getkages.com` login as the apex, because fetch drops `Authorization` across that cross-origin redirect. `/k/<uuid>` is a Kage's only link: its signed-in owner sees the current draft there, everyone else the published head as before. `/preview/<uuid>` permanently redirects to `/k/<uuid>`, and the Library's Preview and fullscreen actions open it. CLI, install, plugin and onboarding defaults use the apex; re-install plugins to pick up the new MCP URL.

- Added the `html` block (`core/html@1.0.0`; Core 1.26.0, Ledger 2.23.0, Atelier 1.22.0) for pasted rich text that no block can hold. A hand-written tokenizer and allowlist (`src/engine/html.js`, shared by both validators and the renderer) keep a subset of elements, attributes, URLs and bounded inline styles; the renderer builds plain React elements and never parses markup with the browser. Hostile content (script, handlers, `javascript:` and other schemes, SVG, forms, embeds, `url()` styles) fails validation; benign clean-ups warn. `markup` must be a literal string: a document whose html markup is an expression, `bind` or composition input is refused before evaluation on every surface. Links are https, `mailto:`, `#fragment` or local; images are https, local or raster data, fetched with `crossOrigin="anonymous"` and no referrer, so no cookies are sent, and need a CORS-enabled host. Tracking risk, accepted by design: an https image's host learns that someone viewed the page, when, and their IP; do not use tracking URLs. The image block's URL rule (`mediaUrl`) is now shared and unchanged. Exported artifact pages name their bundle in `<meta name="kages-bundle">`; a future sanitizer flaw is listed in `src/runtime/html-security.ts`, refusing affected pins everywhere until `migrate_kage` with `apply: true` saves a new version on the current build (rolling the app back to a deploy before such an entry lifts the refusal; re-export files exported before a fix). `export_kage` format `artifact` refuses a Kage with html findings.
- Add the `slides` Kage kind (Core 1.25.0, Ledger 2.22.0, Atelier 1.21.0): ordered normal-block slide frames, fixed 16:9 stage, keyboard/rail navigation, fullscreen and presenter notes/next/timer, Markdown slide-break conversion, and one-slide-per-page PDF printing. Page Kages and the compact `deck` block retain their behavior.
- **Six shipped skills instead of 22.** The plugins (Claude Code, Cursor, Codex), `kages install` and `kages setup skills` now ship `kages` (start here: sign-in, design systems, authoring rules, catalog and examples), `kages-design`, `kages-visuals`, `kages-page-forms`, `kages-convert` and `kages-review`. Content is merged, not dropped: each old skill is now a section or reference of one of the six. Examples ship once, in `kages/reference/examples/`, pinned to `core@1`, instead of once per design system. Old name → new home:

  | Old skill | Now |
  | --- | --- |
  | `kages-core`, `kages-ledger`, `kages-atelier` | `kages` (`reference/systems/<id>.md`) |
  | `kages-login` | `kages/reference/login.md` |
  | `kages-kage-design` | `kages-design` |
  | `kages-artifact-design`, `kages-artifact-art-direction`, `kages-coherent-presentation` | `kages-design/reference/artifact-design.md`, `art-direction.md`, `coherent-presentation.md` |
  | `kages-diagram-authoring` | `kages-visuals` |
  | `kages-kage-diagramming`, `kages-graph-interaction-levels` | `kages-visuals/reference/diagramming.md`, `interaction-levels.md` |
  | `kages-report`, `kages-answer-pages`, `kages-research-briefs`, `kages-decision-guide`, `kages-field-guides`, `kages-slide-decks` | `kages-page-forms/reference/report.md`, `answer-page.md`, `research-brief.md`, `decision-guide.md`, `field-guide.md`, `slide-deck.md` |
  | `kages-markdown-to-kage`, `kages-data-to-kage`, `kages-document-to-kage`, `kages-web-to-kage` | `kages-convert/reference/markdown.md`, `data.md`, `document.md`, `web.md` |
  | `kages-visual-review` | `kages-review` |

- **Old names keep working for this release.** `get_authoring_guide` with an old `name`, and the matching MCP prompts and `kages://workflow/<name>` resources, return the new file behind a one-line "Renamed" notice; they will be removed in the next release. `get_authoring_guide` now also takes `path` together with `name` (for example `name: "kages-page-forms", path: "reference/slide-deck.md"`), and `get_context` lists only the five task skills. The per-system guide (`get_authoring_guide` with `system`) keeps its old `reference/catalog.md` and `reference/system.md` paths beside the new `reference/systems/<id>.md`.
- `kages install` removes the old skill directories it wrote before, when they are untouched; a hand-edited one is kept, reported and no longer tracked. `kages doctor` reports an installed pre-merge skill (for example `~/.claude/skills/kages-core`) as stale.

- `boundary-diagram` 1.2.0 (Core 1.24.0, Ledger 2.21.0, Atelier 1.20.0): drawings use the page's own colours instead of a separate technical canvas, with rounded cards, 1px outlines, 1.5px teal edges, small arrowheads and calmer type (18px semibold titles, 14px mono). Cards take `header: true` to shade a title row, and lines take `align: "end"` for a right-aligned type or value column. Documents pinned to 1.0.0 or 1.1.0 render as before.
- `table` 1.1.0 (Core 1.23.0, Ledger 2.20.0, Atelier 1.19.0): a column with `format: "code"` renders in mono for field names, identifiers and types, and cells wrap only between words, so a table wider than its column scrolls in its own frame instead of splitting words mid-letter on phones. Documents pinned to 1.0.0 render as before.
- `kage-design` adds "Pair, don't stack": put a figure, table or code beside its explanation in a `split` on a `wide` page instead of stacking every block full width; `kage-diagramming` sizes a drawing for its half of the page.
- `boundary-diagram` 1.1.0 (Core 1.22.0, Ledger 2.19.0, Atelier 1.18.0): the drawing centres in its column and scales down to fit, to no less than 72%, instead of sitting at a fixed size pinned to the left; phones keep the full-size scroll. Documents pinned to 1.0.0 render as before.
- Added the `kage-diagramming` skill (`/kage-diagramming`, packed as `kages-kage-diagramming`): Claude's artifact-diagramming skill in Kages terms. `kage-design` now requires one centred column (`reading` or `wide`, never `full` for a document).
- `diagram` 1.6.0 (Core 1.21.0, Ledger 2.18.0, Atelier 1.17.0): a flow that does not fit across its container now reads top to bottom by rank instead of wrapping into a two-column serpentine with wrap-around links; nodes take an optional mono `detail` line; the accent stripe marks only nodes with a palette; the drawing is no longer stretched past its natural size. Documents pinned to 1.5.0 render as before.
- Added the `deck` block for slide decks: one slide at a time on a 16:9 or 4:3 stage with title, section, content, split, quote and stat layouts, a slide rail, speaker notes, keyboard navigation and a public `index` output. Core 1.20.0, Ledger 2.17.0 and Atelier 1.16.0 advertise it; existing pinned documents are unaffected.
- Added `export_kage` format `artifact` (CLI: `kages export <name> --format artifact`): one self-contained page for Claude's Artifact tool with the app's own renderer and the design-system bundle inlined (so it keeps the expression work budget and per-block error boundaries) and both themes. It needs the design-system files, so it runs from a checkout or deployment, not the single-file CLI; remote images are blocked in that frame, so use base64 raster images.
- `diagram-authoring` and `kage-design` now say how to use an installed Archify: sketch a system's structure with it, then build the Kage from declared blocks (`diagram`, `kages from-mermaid`), never from its HTML.
- Added the `kage-design` authoring skill (`/kage-design`, packed as `kages-kage-design`): Claude's artifact-design skill cloned section for section and rewritten for Kages, with a Kage contract of the hard rules a document must meet.
- Added the `artifact-design` and `slide-decks` authoring skills. `artifact-design` carries the Claude artifact design principles (read the request, ground it in the subject, both themes, complete at rest, product-style names) in terms of Kages blocks, designs and briefs.

## [0.1.3] — 2026-10-24

- Added an opt-in public gallery at `/gallery`, search and ranking, one removable upvote per account, and matching CLI/MCP/REST operations. Publishing to the gallery makes a Kage public; revoking access or saving a new draft withdraws the listing.
- Replaced landing-page technical counters with benefits covering self-hosting, AI choice, interactive content, sharing, version history and exports. Fixed narrow-screen overflow from installation commands.


First public release candidate.

### Removed
- The Studio editor (`/studio`, `src/studio`). A Kage is edited by an agent through the CLI, MCP or REST. **New Kage** in the Library
  now creates one from a starter, and `/studio` redirects to the Library.

### Removed
- Templates: the `templates` scope and its Library button, the `search_templates` operation, and the special `templates` repo. Shipped examples are ordinary Kages in an `examples` project, and a clone stays in the source's project. Existing `templates` projects simply become ordinary projects.

### Added
- A Codex plugin: `plugins/kages-codex` (portable `plugin.json`, `mcp.json`, skills) and `.agents/plugins/marketplace.json`, so `codex plugin marketplace add focks/kages` lists Kages. Generated with the other targets; skills carry no Claude-only syntax.
- One link for a whole project: `/r/<uuid>` lists the project's Kages that are published with a public link (live), and sharing with `publish_all` / `kages project share --all` / **Share all** publishes everything in the folder with a link at once (archived and invalid Kages are skipped), with `/r/<uuid>.md` for agents, a **Share project** panel in the Library, `kages project share|link|unshare`, and the `share_repo`, `unshare_repo` and `get_repo_share` operations.
- A hidden note in a share page's raw HTML points agents at the markdown and JSON routes; and a `kages-login` skill ships with the installer and plugins.
- Workspace designs: define your own colours (light and dark), type and corner radius once, keep several per workspace, choose one
  when you create a Kage and change it later. New in the app (**Designs**, with a live preview and a one-colour palette generator),
  the CLI (`kages designs`) and the operation table (`list_designs`, `get_design`, `set_design`, `delete_design`, `set_kage_design`).
  Values are validated against a closed shape (hex colours, a 25-font Google Fonts list, integer radii), contrast is checked against the
  built-in pairs, and each Kage version pins the design it was saved with. See `docs/designs.md`.
- Stack columns refit and stat cards wrap on narrow canvases, so a four-up KPI row stacks on a phone instead of clipping its figures.
- `/agents.md`: a site guide for agents with this deployment's own CLI, MCP and REST commands and the order to call operations in.
- A share link answers agents in markdown: `/k/<uuid>.md`, or `/k/<uuid>` with `Accept: text/markdown`, with install and call
  instructions first and the Kage's own text fenced as untrusted data. Pages advertise it with a `Link` header and `<link rel="alternate">`;
  `/llms.txt` indexes it. The "Are you an agent?" panel gains a copy-a-prompt button.
- Every Kage view (the `/k/<id>` share page and the preview overlay) carries a collapsed
  "Are you an agent?" panel of agent instructions: install the CLI, fetch and check this Kage, connect an agent over
  MCP (local and remote) and call it over REST, each command copyable.
- The artifactory: immutable signed versions, provenance, lifecycle, roles, search,
  events and quotas; one operation table behind REST, MCP, A2A, the CLI and OpenAPI.
- Three design systems (Core, Ledger, Atelier) rendered from one portable document.
- The `kages` CLI, a local workspace, `kages push`, and plugins for Claude Code and Cursor.
- Decision guides: turn a technical answer into an interactive guide (a skill and operation).
- Threaded comments, pinned comment mode, share links with guest feedback.
- Documentation site served as Kages at `/docs`.
- Expressions: `$floor`, `$ceil`, `$abs`, `$join`, `$truncate`, compact numbers and relative dates in `$format`; handlers may write a repeated row by an expression path; blocks may declare `watch`.
- Nine use-case examples (quiz, flashcards, architecture explainer, game, pricing proposal, trip itinerary, incident runbook, meeting notes, portfolio) and a Use cases docs page.
- Faster frames: design-system files and fonts download in parallel, hashed assets are cached immutably, long repeated lists are skipped off screen, and large repeats expand faster; `npm run bench:render` measures it.
- Fixed: `kages screenshot` returned blank space below the first screen for artifacts in a sandboxed frame.
- Research briefs: `rich-text` citations linked to a new `references` block, attributed quotes, a `glossary` block, captions on `scene` and `diagram`, syntax-coloured `code`, a `dangling-cite` lint rule, a starter and a docs page.

### Security
- Fail-closed authentication, CSRF checks on cookie-authenticated writes, existence
  concealment for private Kages, persisted rate limits, an allowlisted host `fetch`,
  and baseline security headers. See [SECURITY.md](SECURITY.md).

- Add the static `boundary-diagram` contract: authored zones, rich cards, nested
  cell endpoints, styled routes and two-way arrows, with checked technical
  light/dark tokens and contained phone scrolling. Existing diagram rendering
  is unchanged. See `docs/boundary-diagrams.md` for the neutral authoring example.
