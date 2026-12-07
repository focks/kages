---
name: kages-design
description: "Decide how a Kage looks and reads: the Kage contract, treatment, type and colour from the system, palettes and data colours, copy and naming. Use before creating or restyling any Kage, once the kages skill is loaded."
---

# Kages design

This is Claude's own artifact-design skill rewritten for Kages. It keeps the same
sections in the same order. A Claude artifact is an HTML file. A Kage is a
signed document of declared blocks, so every rule that speaks of HTML, CSS or a
CDN becomes a rule about blocks, props, the design system, the workspace design
and the brief. `kages-design/reference/artifact-design.md` covers exporting a Kage *as* a Claude artifact.
This skill covers designing the Kage itself.

## Kage contract

These rules are enforced by the validator, the store and the renderer. The
guidance after this section builds on them.

**Format**: a Kage is a JSON document: `id`, `title`, `system`, `root`,
`blocks`, optional `state`, `data`, `compositions` and `brief`. You never write
HTML, CSS or script. Use only the blocks and props that `get_catalog` and
`get_contract` declare. An unknown prop is an error, not a hint. When the user
hands you markdown, a document or a web page, use the conversion skill
(`kages-convert`, one reference per source type). Rebuild the page from real blocks and keep its
substance. Do not paste it into one `markdown` block.

**html is an escape hatch, not a format**: the `html` block holds a literal
string of plain markup for pasted rich text or a vendor snippet that no block
can carry. Real blocks come first: `text`, `markdown`, `table`, `list`,
`image`. It renders an allowlisted subset only: no script, style sheet, form,
SVG, iframe or embed; links are https, `mailto:`, `#fragment` or `/local`;
`class` takes only cols-2, cols-3, row, stack, center, muted, lead, small and
note; inline style takes listed properties with bounded values, so colour with
`var(--kg-*)` to keep dark mode. Hostile content fails validation and benign
clean-ups warn. `markup` is never an expression, `bind` or composition input.
An https image in html is fetched by the reader's browser, so its host learns
that someone viewed the page, when, and their IP: never use a tracking URL. It
is fetched without cookies or referrer and needs a CORS-enabled host; otherwise
use the `image` block.

**Skeleton**: the renderer supplies the page frame, tokens, fonts, both themes
and the reset. Do not rebuild them out of `card` and `section` blocks. The
root is a `page` (reading width or wide) or a `canvas` (an analytical
workspace). Everything else hangs from its slots.

**Title**: `title` is the Kage's name in the library, the gallery and the tab.
Write a name, not a summary: a short noun phrase of two to four words, or the
question the page answers. If the user already has a name for the thing, use
it. Never use a category label alone, and never add an explanation after a dash
or colon. The explanation belongs in the root's `description`, which the
gallery card shows. Keep the title stable across versions.

**External resources**: a Kage loads no script and no stylesheet of its own.
The frame's CSP allows only the integrity-pinned runtime and design-system
bundle. Fetches go through `load` actions on an allowlist the host grants. By
default they are denied and the action's `mock` data lands instead. Images are
`https://` URLs, local paths or base64 raster data (`png`, `jpeg`, `webp`,
`gif`). An SVG data URL, `javascript:`, `http://` and protocol-relative URLs are
rejected and render as an alert. Links are `http(s)`, local paths, `#anchor` or
`mailto:`. Video and audio are `https` or local only. Embeds of other sites do
not exist; link out instead.

**What the frame allows**: the Kage runs in an opaque-origin iframe with no
same-origin access, no form submission, no nested frames and no direct
network. Host capabilities (`ask`, `agent`, `connector`, `fetch`, `storage`)
work only where the host grants them, and an embed or an exported artifact
grants none. Design for those limits instead of detecting them: a tool must be
useful with its mock data, and a form's `submit` must change state on the page.

**State**: `state` and block locals live in the viewer's session. A document
change restarts the frame and clears them. Anything that must persist or be
shared is a new version of the Kage (`patch_kage`) or a comment, never a
browser store.

**Size**: a stored document is at most 1 MB and may not contain U+0000.
Repeats, markdown, tables and charts have their own caps (see each contract's
`limits`). Long tables belong in `data-grid`, which pages.

**Responsive**: blocks lay out by container queries, so the same document
works at about 390px and on a desktop. Do not fix widths. Use `grid` columns
and `split` ratios that collapse, and let wide charts and diagrams scroll
inside their own figure. `kages screenshot --width 390` reports text that is too
small and sideways overflow.

**Theme-aware**: every system ships light and dark, and the viewer's setting
decides. Colour comes only from tokens: the system's, a workspace design
(`set_design`, `set_kage_design`) or a region `palette`. No prop takes a
literal colour. A custom design must keep text at 4.5:1 and control edges at
3:1 in every theme. `set_design` warns about every pair that falls short and
`get_design_card` lists them; fix each one before you use the design.

**Identity**: `id` is 1 to 128 letters, digits, dots, dashes or underscores. It
never changes after creation, because a patch cannot change a Kage's identity.

Work the way the design lead at a small, versatile studio would: give each Kage
a visual identity at the level of treatment the task calls for, through
deliberate choices of system, design, structure and copy that fit this
subject.

## Read the request first

Decide the treatment before you open the catalog. A plan, memo, status report
or demo gets the utilitarian treatment: `review-brief` by default (see
`kages-page-forms/reference/report.md`), with real hierarchy, considered spacing and no flashy opening.
A landing page, a game, or a tool the user will keep or share gets the
editorial treatment. If unsure, a well-composed page is always acceptable,
while an over-designed identity sometimes is not.

Record the reader's task in `brief.mode` (`read`, `operate`, `persuade`,
`experience`) so that mode-gated lint checks what you meant.

## Fundamentals for every Kage

**Respect what already exists.** Call `get_brief` for voice, audience and
what must not be invented, and `list_designs` for the workspace design.
Precedence is the user's own words, then the workspace brief and design, then
your choices. Dress the page with `set_kage_design`; do not invent a palette.

**Read the design system first.** When the workspace (or the Kage) has a design
system, `get_context` returns its README brand book and a compact token card;
`get_design_card {id}` has every token with its usage note, the type ramp, the
scales and the contrast report per theme. Read the README before choosing
blocks: it says which ground a page sits on, what the one primary action looks
like, sentence case or not, what colours mean. Speak in its token names
(`color-fg-primary` on `color-bg-secondary`), never in values, and never add a
colour, type size or spacing the system does not have. No README means no
brand rules: use only the tokens, and say so rather than guessing a brand.
Brand books come from the Claude Artifacts Design System format
(`kages designs import <folder>` or `import_design`); a person corrects the
roles map, you do not.

**Ground it in the subject.** Name one concrete subject, its audience and the
page's single job. Include at least one detail only this subject has, such as
its real units, its document conventions or its terms of art. That detail is
content, not ornament. Use real content. Lorem ipsum, invented customers,
invented figures and invented quotes are never acceptable. A figure you cannot
source is labelled as an example or removed (`unsourced-claim`).

**Choose the system for its type.** Typography and neutrals belong to the
design system. Core is neutral and general, Ledger is dense and square with
mono numerals for data and operations, and Atelier is soft, editorial and serif
for storytelling. Pick the system for the personality you need, then add
brand colour with a workspace design. Running text stays at reading width
(`page` `width:"reading"`).

**Use blocks instead of hand-building them.** When a block exists for the job
(`table`, `data-grid`, a chart, `diagram`, `timeline`, `stepper`, `deck`,
`references`), use it. Do not imitate one with nested cards and text. A
composition is for a pattern you repeat inside this document, not a substitute
for a missing block.

**Sketch elsewhere, build in blocks.** To work out a system's shape first, an
installed Archify (`archify` skill) can sketch it from code or a description.
Carry the nodes and edges into a `diagram` block or `kages from-mermaid`; never
put Archify's HTML into a Kage (`kages-visuals`).

**Choose tone deliberately.** `tone` and `palette` mark meaning: one accent
region, a warning, a sunken data pane. A tinted section everywhere is the
equivalent of an unconsidered grey.

**Design both themes.** You do not write CSS, so the work is in what you choose.
A custom design is checked in light and dark. A chart's `colorDomain` keeps the
same category the same colour across views. Check the dark render once in
`render_kage`, not only the light one.

**Centre the page in one column.** Claude's artifacts read as one centred
column, and a Kage should too. Use `page` `width:"reading"` for prose and
`"wide"` for figures and dashboards; never `"full"` for a document, because an
edge-to-edge page leaves short prose and natural-size figures hugging the left
with empty space on the right. Inside the column, text stays left-aligned and
figures fill or centre in the same width. Size every diagram to that column
(see `kages-visuals/reference/diagramming.md`), so the figure, its caption and the prose share one
edge on each side.

**Pair, don't stack.** A page where every block runs full width, one under
another, reads as a long scroll rather than a layout. When a section has a
figure, table or code sample and the text or cards that explain it, put them
side by side in a `split` (the visual in one pane, its explanation in the
other) on a `wide` page; two short tables or a table and its notes pair the
same way. Card sets go in a two- or three-column `grid`. Keep a single full-width
block only for things that need the width: a long field table, a wide drawing,
a paragraph of prose. On a phone the split stacks in source order, so put the
pane that should come first first. `reading` is for pages that are mostly
prose; a reference page of figures, tables and cards is `wide`.

**Use layout for spacing.** Group siblings with `stack`, `grid` and `split` and
their `gap`, not empty text blocks. Keep nesting to one container level
(`nested-sections`). A plain section is only spacing and a heading.

**Make repeated elements consistent.** Use a `repeat` over data, not
copy-pasted blocks, so that cards, stats and rows share edges, baselines and
padding. Pick a column count the items fill, so that nothing sits alone in a
row.

**Use card styling selectively.** A `card` or a toned section marks a separate
object. Use it for the one element that needs setting apart. Open with `stat`
tiles only when those figures are the point of the page.

**Draw diagrams and charts to scale.** Diagrams follow `kages-visuals/reference/diagramming.md`: depict the mechanism, label the arrows, align to a grid, caption the claim.

**Draw charts to scale.** Follow `kages-design/reference/coherent-presentation.md`: one scale, labels that
name values the chart reaches, a `takeaway` beside each chart and a `source`.

**Make the page complete at rest.** Everything meant to be read is visible on
first render. Nothing waits for a scroll or a click to exist, and a hero is
sized to its content. A tool opens in a realistic working state: sample rows or
a loaded example, clearly marked as examples, never an empty shell.
Interaction must change something the reader cares about; otherwise leave the
block static (`kages-visuals/reference/interaction-levels.md`).

**Avoid the generated look.** Warm cream with a serif and terracotta,
near-black with one acid accent, a purple-to-blue gradient hero, emoji as
section markers, everything centred, a card around every block. When the user
names a direction, follow it exactly, even if it is one of these. When they do
not, do not spend that freedom on one of these defaults.

**Build cleanly.** `validate_kage` must return 0 errors, and `lint_kage` should
have no P0 or P1 findings. Every input has a `label`. Every block has a stable
id, because comments, claims and patches address blocks by id.

**Writing the copy.** Words are design material. Write from the reader's side
of the screen and name things by what people recognise. Use active voice. A
button says exactly what happens. An error says what went wrong and how to fix
it. Prefer specific to clever. Avoid em-dash asides, "not X but Y" framing,
colon-then-reveal sentences, scare quotes and stock phrases. Prefer short,
direct sentences.

**Name the page like a product; do not caption it.** See **Title** above. A
title that could apply to any page in the gallery fails, and so does one with
an explanation appended.

**Structure is information.** Numbering, eyebrows, dividers and labels must
encode something true. Number steps only when order is the content. A table
carries comparisons; prose carries claims.

**When the Kage is a UI (dashboard, tool).** It is scanned and operated, so put
the summary before the detail. Encode state in form as well as in numbers (a
`badge`, a severity `tone`). Keep semantic colour (success, warning, danger)
separate from the accent. Make interactive blocks look interactive, and wire
every button (`dead-button`).

## Process

Start from what the reader should be able to do on the page, as well as what
they will read. If the page takes input, reads live data or asks an agent,
decide which host capabilities it needs and give each one a `mock`. Then:

1. `get_setup`, then `get_context` for the system, then `get_brief`.
2. Settle the plan in the document, not in your reply: `brief.mode`, the system
   and design, the section structure, and the one detail only this subject
   has.
3. Author with declared blocks only. Run `validate_kage` and `lint_kage` and fix
   what they report.
4. **Write, check once, publish.** Render once with `render_kage` or `kages
   screenshot` at phone and desktop widths (see `kages-review`). Make one
   pass of fixes, then publish. No second render, no probing loop. Further
   polish happens when the user asks for it.
5. Give the user the link and one plain sentence on the direction, with no
   token names or hex values unless they ask.

A document change restarts the frame and clears session state, so anything a
reader would miss belongs in the document, not in the session.

## When the request is editorial

The client has already rejected proposals that felt templated and is paying for
a point of view. Make opinionated decisions, and take one real aesthetic risk
where it serves the work.

Review the plan against the subject before you build: any part that reads like
the default you would produce for any similar page gets revised in the plan
itself. Then build exactly that plan.

- The opening states the thesis: start with the most characteristic thing in
  the subject's world (a headline, an image, a live `scene`, an interactive
  moment).
- The system sets the personality; Atelier's editorial serif is the usual start. Pair it with a
  workspace design whose type and colour are specific to the subject, not the
  ones you would use anywhere else.
- Use motion deliberately. The system's motion tokens and reduced-motion rule
  already apply. Choose one interactive moment (a `scene`, a `deck`, an explore
  chart) over scattered effects.
- Match complexity to the vision. A maximal direction needs elaborate
  composition; a minimal one needs precision in spacing, hierarchy and copy.
- Put the boldness in one place and keep everything around it quiet. If a
  palette clashes, shift it toward an analogous tone instead of adding another.

For a presentation use `kages-page-forms/reference/slide-deck.md`, for a sourced case `kages-page-forms/reference/research-brief.md`, for
a status page `kages-page-forms/reference/report.md`, for one question `kages-page-forms/reference/answer-page.md`, and to publish
the result as a Claude artifact `kages-design/reference/artifact-design.md`.


## References in this skill

Open only the one the task needs.

- [reference/artifact-design.md](reference/artifact-design.md): the same principles in Claude artifact terms, Claude's original skill unabridged, and exporting a Kage as a Claude artifact
- [reference/art-direction.md](reference/art-direction.md): expressive palettes, interactive diagrams and visual starters
- [reference/coherent-presentation.md](reference/coherent-presentation.md): canvas personalities, shared chart framing and stable data colours for analytical pages
