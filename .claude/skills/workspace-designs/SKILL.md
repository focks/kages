---
name: workspace-designs
description: "Workspace design systems: Kages of kind design-system (brand book, tokens, roles on a base system), chosen per Kage at creation and pinned per version. Covers src/engine/design.ts and design-system/, the render index records, the design ops and migrate_designs, the renderer and the /k design page. Read before changing tokens, fonts, theming or how a Kage is dressed."
---

# Workspace designs

A design is a **skin on a base system** (core, ledger or atelier), not a new system: a new system needs a
contract for every block, a skin needs only the ~20 `--kg-*` variables components already read. Pure code is
`src/engine/design.ts`; UI is the design system's own `/k/<uuid>` page (`src/components/dashboard/designs/
design-page.tsx`); CLI is `kages designs`.

## A design system is a Kage

As a Design System is an Artifact in Claude Artifacts, a design system is a Kage of kind `design-system`
(`src/engine/design-system/kage.ts`): `doc.designSystem` is the DesignDef minus `id`/`name`, which are the
Kage's `id` and `title`; it has no blocks and is validated by `validateDesign` (checkDesignSystemDoc), not the
block validator. So versions, provenance, visibility (private by default), comments, archive, search, projects
and links are the Kage's own, and it is listed on /kages with a generated cover (card.cover) and a
"Design system" label (`list_kages {kind}`, `?kind=design-system`).

- **Records are the render index.** `kage_designs` holds one record per design id: the lite definition, the
  Kage's name (`kage`), the Kage version as `revision`, and the `default` flag. Every version of the Kage rewrites
  it (`Store.indexDesign`, from writeVersion); deleting the Kage drops it. Every load reads the records, so a
  write about one Kage resolves the design it references (and the default) without loading the design Kage.
- **Use vs see.** Any member may *use* a design id (pin its render values); *seeing* it (list, page, README,
  card, `designSystems`) follows the Kage's read gate, and an unreadable one reads as `not_found`.
- **Choosing at creation.** `create_kage`/`generate_kage`/`outline_to_kage` take `design` (id or Kage name;
  `""` = none); none = the workspace default. `get_setup`/`get_context` list `designSystems` (id, name, kage,
  uuid, default, cover). `set_default_design` (admin) is the app's only design control; it publishes a private
  design Kage to the workspace, since the default dresses every member's new Kages.
- **Writes.** `import_design`/`set_design` (admin) write the next version of the Kage (create on first);
  `create_kage`/`patch_kage` on a design-system doc work too (write grant). The list/get/set/delete wrappers stay
  for old clients and are deprecated in their summaries.
- **Before migration.** A record with no `kage` is a #61 workspace design: it keeps its def and book
  (kage_design_books, or inline before 20261209) and reads as before. `migrate_designs` (admin, idempotent)
  turns each into a one-version Kage written as its last author (change kind `migration`), private, the default
  published to the workspace; the id is kept, so references keep resolving. If the id is an ordinary Kage's
  name the Kage is `<id>-design`. Persistence loads the legacy books for that op only (store-instance).
- **No authoring UI.** The app views, finds, shares and discusses; it has no editor, picker or form for designs.
- **Agents build them.** The shipped `kages-design-systems` skill (source `.claude/skills/design-systems`, packed
  by build:form-skills) takes an agent from a codebase to tokens.json + README, `import_design`, the card and the
  `/k` page; the `kages` skill picks one at creation from `designSystems`. Change import, roles, fonts or the card
  and that skill must still be true: re-run its Aalo walk-through.

## The rules that keep it safe

- **Closed shape, never pasted.** `validateDesign` accepts only known roles, hex colours (re-serialised from parsed
  RGB), fonts looked up *by name* in the `FONTS` catalogue, and integer radii. `designCss` builds the stylesheet from
  that checked shape only, so no author text reaches CSS and the frame's CSP needs no change (Google Fonts is already
  allowed). Add a font by adding it to `FONTS` with the weights Google really serves: a weight a family lacks fails the
  whole stylesheet.
- **A snapshot is data too.** A stored `resolved.design` is rebuilt with `readSnapshot` (same checks) before it becomes
  CSS; a tampered one renders in the system's own look.
- **Complete in both themes.** A snapshot holds all 16 roles for light *and* dark. A light rule alone would leak a light
  colour into dark mode; the dark rule restates every role (`.dark .kg-kage.kg-design` out-specifies a system class).
- **Pinned per version.** `writeVersion` snapshots the design into `resolved.design`, like it pins design-system assets.
  Editing a design reaches a Kage only on its next version (`set_kage_design` re-applies). A deleted design keeps the
  previous snapshot so the Kage stays editable; an unknown id on a *new* reference is `not_found`.
- **Default design = new Kages only.** First version with no `design` field takes the workspace default; `design: ""`
  opts out and is dropped from the stored doc. An existing Kage never follows a changed default.
- **Contrast is advice, not a gate.** `set_design` saves a weak palette with a warning naming the failing pairs (the 21
  pairs in `contrast-pairs.json`, both themes); `paletteFromBrand` generates one that passes every pair (tested on
  nine colours including white, black and yellow). Do not turn this into a hard error: in-progress edits must save.

## Wiring a Kage to a design

`doc.design` is the id; `set_kage_design` patches `/design` (and `/system` to the design's base unless `keepSystem`).
The renderer reads `props.design ?? doc.resolved.design`; the frame restyles in place on a `design` message (same
React key, so state survives), it does not reload. The card (`card.design`) and the /k header name the design
system a Kage uses and link to it (`/designs/<id>` resolves to its `/k/<uuid>`).

## Design systems (brand book + tokens)

A design can also be a **design system** in the Claude Artifacts format: `readme` (markdown brand book,
≤64 KB), `sections` (≤8 more `{name, markdown}`), `tokens` (the Artifacts tokens.json list grammar) and
`roles` (Kages slot → the brand's token name). Code: `src/engine/design-system/` — `color.ts` (hex/rgb/hsl/
oklch parsed and re-serialised), `tokens.ts` (validateTokens: every drop has a path and a reason;
compileTokensCss), `system.ts` (roles, guessRoles, liteDef/bookOf, systemCss), `interop.ts` (import/export,
DTCG conversion), `report.ts` (card, contrast incl. pairs named in usage notes).

- **Roles, not renames.** The 16 colour roles, `radius-sm|md|lg`, `space-1…8` and `type-title|heading|body|
  small|code` point at the brand's tokens. Tokens without roles get a name-based guess at validation, so a
  stored system always says which token each slot uses. Explicit `colors`/`fonts`/`radius` still win.
- **Prefixed inside a Kage.** The scoped stylesheet emits brand variables as `--ds-<name>`: the systems'
  CSS reads unprefixed `--space-3`, `--paper`, `--font-mono`, and a brand token of that name must not restyle
  them. Only roles reach `--kg-*`. Export (`tokens.css` layout) keeps the exact names.
- **Book apart from record.** Every load reads every `kage_designs` record, so the record holds render data
  only (`liteDef`: tokens without usage/samples). The book (README, sections, full tokens) is in the design
  Kage's document, loaded by the design reads (readScope names the Kage). `kage_design_books` only serves
  designs not yet migrated (`store-instance.designBookIds`); before 20261209 those ride inline as `record.book`.
- **The snapshot pins values, not the book.** `resolved.design.system` = lite tokens + roles; `readSnapshot`
  re-validates it and drops a tampered system whole.
- **Fonts.** Google Fonts only in phase 1: a family led by any other font validates with a
  `font-not-served` warning and renders in the next font of its stack.

## Extending

- A new colour role: add to `COLOR_ROLES`, base palettes come from `public/ds/tokens.json`, add the role to
  `ROLE_GROUPS` (a test requires every role exactly once) and to `contrast-pairs.json` if it is text or a control.
- A new token kind (spacing, shadow): add it to the closed shape in `validateDesign`, to `resolveDesign`/`designCss`,
  to `readSnapshot`, and test hostile values first. Never accept a free-form CSS string.
- Arbitrary HTML blocks are deliberately **not** part of this. If ever added they belong in their own opt-in,
  nested-iframe block with no same-origin access, not in a design.
