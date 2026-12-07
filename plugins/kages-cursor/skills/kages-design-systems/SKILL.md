---
name: kages-design-systems
description: Build or update a design system (brand book, tokens, roles) from a codebase, token file or design doc, import it and check its contrast. Use when the user asks for a brand or design system, or wants Kages to look like an existing product.
---

# Kages design systems

A design system is a Kage of kind `design-system`: a README brand book, up to 8 more Markdown sections,
`tokens.json` in the Claude Artifacts grammar and **roles** that point Kages' own slots (16 colours, three radii,
six spacing steps, five type styles) at the brand's token names. Every Kage built on it pins its values, and
agents read its README before building. You build it once from the product's real sources; Kages never invents
a value for you.

Use this skill when the user asks for a brand or design system, or wants a Kage to look like an existing
product, site or app. To *use* a design system that already exists, you do not need this skill: pass its id as
`design` when creating (the `kages` skill), and read it as the `kages-design` skill says.

## 1. Find the sources (never invent values)

Read before writing anything. In a codebase, look for, in this order:

- CSS custom properties: `globals.css`, `:root { --… }` and `.dark { --… }` blocks (light and dark values).
- Tailwind: `tailwind.config.*` `theme.extend`, or Tailwind 4 `@theme` blocks in CSS.
- Theme files: `theme.ts`, `tokens.ts`, `colors.ts`, MUI/Chakra/shadcn theme objects, `components.json`.
- Token files: `tokens.json`, Style Dictionary or DTCG (`$value`/`$type`) exports, Figma token plugin output.
- Design docs: a brand guide, `DESIGN.md`, Storybook docs, a README section on colour or type.
- Fonts: `next/font` calls, `@font-face`, `<link>` to Google Fonts. Logos: `logo*.svg`, `public/`, `icon.svg`.

The user may hand you a finished folder (README.md + tokens.json): review it against steps 2-4, then
import. Import reads only `tokens.json` and top-level `*.md`; logos, subfolders (`components/`) and scripts
are not stored, so refer to logos in the README by their path in the product.

Write down where each value came from. A value you cannot find is left out and named to the user as missing;
do not fill it with a guess or a "sensible" default. If two sources disagree (CSS says one blue, a doc says
another), the code the product renders from wins; say so.

## 2. Write tokens.json

Use the Artifacts list grammar ([reference/tokens-grammar.md](reference/tokens-grammar.md)): `color` with
`themes` and tokens whose value is per theme, `type` with `families` and `groups` of named styles,
`spacing`, `radius`, optional `shadow` and further families. Name tokens as the product names them (keep
`color-bg-secondary` if the CSS variable is `--color-bg-secondary`), so the brand book and the code agree.

- **Every token gets a usage note** saying where it goes and where it must not: "Section heading inside a
  page; modal title", "Marks only, 3.2:1 on white, never text". Agents place a token by its note; a token
  without one is reported by import and is nearly useless.
- **Both themes** when the product has dark mode: give each semantic colour a value per theme id.
- **Fonts from the served catalogue.** Kages loads Google fonts by name: Inter, IBM Plex Sans, DM Sans,
  Manrope, Space Grotesk, Work Sans, Poppins, Nunito, Outfit, Plus Jakarta Sans, Source Sans 3, Roboto,
  Bricolage Grotesque, Lexend, Fraunces, Playfair Display, Lora, Merriweather, Source Serif 4, Libre
  Baskerville, DM Serif Display, IBM Plex Mono, JetBrains Mono, Roboto Mono, Fira Code, Space Mono. Keep the
  product's real stack in `type.families`; a family led by another font imports with a `font-not-served`
  warning and renders in the next font of its stack. Tell the user rather than swapping the brand's font.
- Already have a DTCG/W3C token file? Import it as is: it is converted, and whatever could not be placed is
  listed in `dropped`. You still add usage notes afterwards (export, edit, re-import).

## 3. Write README.md, the brand book

The README is what agents read first, so write rules, not a value list
([reference/brand-book-template.md](reference/brand-book-template.md)). Each rule **names tokens**
(`color-fg-primary` on `color-bg-secondary`), never hex values. Cover: what the product is and its tone;
principles; colour meaning (what each colour is for and never for); type (which style for what, weights,
case); layout (widths, rhythm, radii, borders vs shadows); components; voice; do and don't. Up to 8 further
Markdown files become sections (`pages.md`, `components.md`); keep each one about one subject.
Only write rules the sources support. A brand book of the product as it should be is fine when the user
asks for one; say which rules are new.

## 4. Map roles when the guess is wrong

Import guesses roles from token names (`paper` ← `bg`/`background`/`canvas`, `ink` ← `fg-primary`/
`foreground`, `accent` ← `primary`/`interactive-primary`, `type-body` ← `body`, …) and reports how many of
the 30 slots it mapped. Read the result on the card: check at least paper, surface, ink, ink-muted, accent,
accent-ink and focus against what the README says the page, card, text and primary action use. When a slot points at the wrong token, or stays unmapped, set it
explicitly: `roles` on `import_design`, or in the file as `meta.kages.roles` (the CLI reads it from there):

```json
"meta": { "kages": { "base": "core", "roles": { "paper": "color-bg-secondary", "accent": "color-interactive-primary", "type-title": "title-page" } } }
```

The colour slots are paper, surface, sunken, line, line-control, ink, ink-muted, accent, accent-ink,
accent-soft, wire, wire-soft, success, danger, danger-soft, focus; then radius-sm|md|lg, space-1|2|3|4|6|8
and type-title|heading|body|small|code. Fonts follow the type roles: the family of the `type-body` style
dresses body text, `type-title` the display face for titles, `type-code` code; no separate font step. `base` (core, ledger or atelier)
supplies every slot you leave unmapped and the block shapes; pick it for the product's personality.

## 5. Import, read the report, fix, re-import

```
kages designs import <folder>            # README.md + tokens.json + other top-level *.md
kages designs import tokens.json --readme README.md --id acme --name "Acme"
```

Over MCP: `import_design {files: {"tokens.json": "…", "README.md": "…", "pages.md": "…"}, id?, name?, base?, roles?}`.
Importing needs workspace admin. The first import creates the design-system Kage (private); each later
import with the same id is its next version (see Updating). The result has `notes` (roles source and coverage, missing usage notes),
`dropped` (every value not kept, with its path and reason) and `warnings` (contrast). Fix the source files
for each one and import again; never leave a dropped value unexplained. The CLI prints `not kept` and `!`
warning lines only when there are any (add `--json` for the full result); no lines means nothing dropped.

Then check it:

- `get_design_card {id}` (CLI `kages designs card <id>`): roles with light and dark values, every token with
  its note, the type ramp, and the contrast report for **every theme** (the Kages pairs plus every pair the
  usage notes name). A failing pair is reported, not changed: fix the brand's value only if the user agrees,
  otherwise remap the role or tell them which pair fails.
- Open `/k/<uuid>` (the path import returns) and look through its tabs: Overview (roles and contrast),
  Brand book (README and sections), Colours, Type, Spacing and radius, Components, Source and history.

## 6. Hand off

Tell the user the design system's id and its link. In a local workspace (`--local`, `kages mcp --local`)
there is no hosted link and no `/k` page to open unless the app runs against it: give the id and say the
page check was not done. Set it as the workspace default (`set_default_design`,
`kages designs default <id>`) **only when the user asks**: the default dresses every member's new Kages and
publishes the design to the workspace. To build on it now, follow the `kages` skill and pass
`design: "<id>"` to `create_kage`, `generate_kage` or `outline_to_kage` (CLI `create --design <id>`).

## Updating and re-syncing

The source files are the truth, not Kages. When the product's tokens change, re-read the sources, update
tokens.json and README.md, and import again **with the existing id**:
`kages designs import <folder> --id <existing-id>` or `import_design {id: "<existing-id>", files}`. That
writes the next version of the same design-system Kage. Without an id, import derives one from the name in
tokens.json, so a renamed brand or a first import made with `--id` turns into a second design system and the
Kages built on the first never see the update. Find the id in `designSystems` or `kages designs list`. If the first import set `--name`, pass it again too;
otherwise the name is read from tokens.json.
Edit the files, not the stored Kage. Kages already built on it keep the values they pinned until their next
version (`set_kage_design` re-applies). `export_design {id}` (`kages designs export <id> -o <dir>`) writes the
folder back out with base and roles in `meta.kages`, but not the id: pass `--id` again when you re-import it.
The README's generated "Consuming this system" section is dropped again on import.

## Worked example

[reference/aalo-walkthrough.md](reference/aalo-walkthrough.md): a real product's design system from its
codebase to an imported Kage and a first Kage built on it, with the import report.
