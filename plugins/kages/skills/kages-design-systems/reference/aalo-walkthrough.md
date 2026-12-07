# Worked example: Aalo, from codebase to design system

Aalo is a Next.js app for teachers. Its design system was written from the code and imported unchanged.

## Sources read

- `src/styles/globals.css`: every `--color-*` variable in `:root` (light) and `.dark` (dark), the font
  families, and the spacing, radius, shadow, size and z-index variables. Token names are the variable names
  without `--`.
- `src/lib/theme/variants.ts` and `src/components/ui/`: the component recipes the brand book describes.
- `src/components/brand/Logo.tsx` and the logo SVGs: the brand colours (`brand-ink`, `brand-amber`, …).
- Fonts: Inter, Lexend and JetBrains Mono, all three in the served catalogue.

## Files written (`design_system/`)

- `tokens.json`: 101 tokens in the list grammar, light and dark themes, a usage note on every token,
  `type.families` `sans`/`display`/`mono`, type groups Display, Text and Mono (`title-page`,
  `title-section`, `body`, `caption`, `code`, …), `spacing`, `radius`, `shadow`, plus `size` and `zIndex`.
- `README.md` (10 KB): principles, colour meaning, type, layout, states and motion, voice, iconography,
  logo, building a page; every rule names tokens.
- `pages.md` and `adoption.md`: two sections (page templates; what changed in the codebase).
  `components/*.md` sits in a subfolder, which import does not read.

## Import

```
$ kages designs import design_system
design system 'aalo' imported as Kage aalo v1 (/k/<uuid>)
  roles guessed from token names: 30 of 30 slots mapped
```

Nothing dropped, no warnings: every token parsed, and the names follow common conventions
(`color-bg-secondary`, `color-fg-primary`, `color-interactive-primary`, `title-page`, `body`), so every
role was guessed. The guesses were still checked on the card: `paper` is `color-bg-secondary` (the canvas
the README names), not `color-bg-primary`, because the guess skips a ground equal to the card surface.
Fonts needed no separate step: `type-body` is `body` (sans, Inter), `type-title` is `title-page`
(display, Lexend), `type-code` is `code` (mono, JetBrains Mono).

## Check

```
$ kages designs card aalo
| `paper` | `color-bg-secondary` | #f7f6f3 | #14161c |
| `accent` | `color-interactive-primary` | #1b2233 | #f0b34a |
…
### Light
All 27 pairs pass.
### Dark
All 27 pairs pass.
```

Then `/k/<uuid>`: the Brand book tab shows the README, `adoption` and `pages`; Colours and Type match the app.

## First Kage on it

With one design system in the workspace, the `kages` skill uses it without asking:
`create_kage {doc, design: "aalo"}` (CLI `kages create page.kage.json --design aalo`), and the hand-off
names it: "Built on the Aalo design system."
