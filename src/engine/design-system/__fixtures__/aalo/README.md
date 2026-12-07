# Aalo design system

The rules every Aalo screen follows. Read this file first, then the component doc for whatever you are building in `components/`, then `pages.md` for the page template.

**Where things live**

| What | File |
|---|---|
| Color, shadow and layout variables the app renders from | `src/styles/globals.css` (`:root` for light, `.dark` for dark) |
| The same tokens as data, with a usage note on every one | `design_system/tokens.json` |
| Component class recipes | `src/lib/theme/variants.ts` (Button, Input, Card, Badge, Alert) |
| Primitives | `src/components/ui/` |
| Logo | `src/components/brand/Logo.tsx` (`AaloLogo`, `AaloLockup`), `design_system/logo/` |
| Page templates and the route map | `design_system/pages.md` |
| What is done and what is left | `design_system/adoption.md` |

A token named `color-bg-secondary` here is the CSS variable `--color-bg-secondary` in code, used as `bg-[var(--color-bg-secondary)]` in Tailwind. Never write a hex value, a Tailwind palette class (`text-gray-500`, `bg-purple-50`) or `text-white` in app code.

---

Aalo is a workspace where teachers write worksheets, run classes and grade tests. The interface stays out of the way: a warm paper canvas, ink for the thing to do next, a lamp-amber glow for where you are, and a small set of colors used only where they mean something.

## Principles

- **One of each.** One page width, one page header, one card, one button, one control height, one tab pattern. If a page needs something the system lacks, add it to the system - do not style it in place.
- **Ink acts, amber shows where you are.** The one primary button in a view is solid ink (`color-interactive-primary`); in dark it becomes lamp amber. The current place - active nav item, current chapter, selected card - is lit with the amber tint `color-interactive-primary-subtle`. Nothing else is a solid fill.
- **Borders, not shadows.** Cards sit on the canvas with a `color-border-primary` hairline and no shadow. Shadows are reserved for things that float: `shadow-md` for menus and toasts, `shadow-lg` for modals. The one exception is `shadow-sm` under filled and outline buttons and the active pill, which makes them read as pressable.
- **Color means something.** Ink is action. Amber is you-are-here and pinned. Blue is a link or information. Green is done or published. Orange needs attention. Purple is AI. Red is destructive or failed. Subject labels bring their own color, as a dot and a folder tint only.
- **Tokens only.** No hex values and no Tailwind palette classes (`text-gray-500`, `bg-purple-50`, `text-white`) in app code. Every color is a `--color-*` variable.

## Color

- Put every dashboard page on `color-bg-secondary` and its content in cards on `color-surface-primary`. Page headers sit directly on the canvas with no band. Use `color-bg-primary` as the ground only for the editor top bar and for full-bleed reading and editing pages (note, worksheet editor, public pages).
- Set text in `color-fg-primary`; descriptions and table cells in `color-fg-secondary`; meta lines and resting icons in `color-fg-tertiary`. `color-fg-muted` is for placeholders and disabled labels only.
- Fill the primary action with `color-interactive-primary` and label it with `color-fg-on-primary` - never a literal white, because in dark the fill is amber and the label is ink. Links and inline text actions use `color-fg-accent`, the only blue text. Text and icons on the amber tint use `color-fg-accent-strong`.
- Mark a control with `color-border-secondary` (3:1). `color-border-primary` is decorative: card outlines and dividers.
- Status: `color-feedback-success` on `color-feedback-success-bg` for Published and saved; `color-feedback-warning` (orange, distinct from the amber selection tint) on its bg for due-soon, needs-attention and the Trash notice; `color-feedback-error` on its bg for errors and overdue; `color-ai` on `color-ai-bg` for anything a model wrote. Always pair the color with a word or icon.
- The brand colors (`brand-ink` and `brand-amber` from the logo, plus `brand-blue`, `brand-green`, `brand-purple`) are for the logo, the app icon, the cover and marks: `brand-green` for progress bars and check icons, `brand-amber` for the pinned star. Neither is a text color.
- Dark is the same system: canvas `color-bg-secondary` darkest, surfaces step lighter as they rise (primary, secondary, tertiary, raised). Never branch on theme in a component (`d ? 'text-purple-400' : 'text-purple-600'`); the token already switches.

## Type

- Three families: Lexend (`--font-display`) for the page title, auth and public titles and stat figures; Inter (`--font-sans`) for everything else; JetBrains Mono (`--font-mono`) for share codes and LaTeX source. Lexend echoes the round, single-weight letters of the logo.
- Every dashboard page has one h1 in `title-page`. Sections use `title-section`, cards and rows `title-card`.
- `body` (14/20) is the app default. Use `body-lg` (16/26) wherever someone reads at length: notes, worksheet content, public pages.
- `caption` (12px) is the smallest size for content. `overline` (11px, uppercase) is for group labels only. Nothing below 11px.
- Weights: 400 for copy, 500 for labels and buttons, 600 for titles. No 700 or 800 in the app.
- Sentence case everywhere: "New worksheet", "Needs grading". No Title Case, no exclamation marks, no emoji.

## Layout

- Summaries are quiet: open a page with a StatStrip (four figures in one band), then put the work first - what needs grading, the table, the documents - with a narrower right column for what is coming up.
- The dashboard shell is the Sidebar as an 84px rail of labelled icons (`sidebar-collapsed`), a 248px ContextPanel on sections with their own structure (Worksheets, Tests, Classes, Settings), the work column, and a 360px Inspector for the selected item. Every navigation icon carries its name; icon-only buttons are for row and toolbar actions only, and always have a Tooltip. Each page is a PageHeader on the canvas, then one content column at `page-max` (1152px) with gutters of `space-8` on desktop, `space-6` on tablet, `space-4` on mobile. Reading and form pages narrow to `reading-max` (768px). No other widths.
- Vertical rhythm: `space-8` above the page title; `space-6` from header to content and between cards in a group; `space-8` between sections; `space-4` in card grids; `space-5` inside a card.
- Every control in a row is the same height: `control-md` (36px) on desktop, `control-lg` (44px) on touch layouts and auth and public pages, `control-sm` (32px) only in dense toolbars and table rows.
- Radii: `radius-sm` for badges and small controls, `radius-md` for buttons, inputs and nav items, `radius-lg` for cards and modals, `radius-full` for avatars, dots, switches and label pills. Nothing else.
- Separate with space and surface contrast first; add a divider only between rows of a list or table.

## States and motion

- Focus is a solid 2px `color-border-focus` ring offset 2px, on every focusable element, in both themes. Fields add a 4px `color-interactive-primary-subtle` halo. Nothing moves on focus; a pressed button drops half a pixel.
- Hover changes a fill by one step (`color-interactive-tertiary-hover` for ghost things, the `-hover` token for filled ones). Clickable cards darken their border and take `shadow-sm`.
- Disabled is 50% opacity with `not-allowed`; keep the label.
- Loading a page or list shows Skeletons shaped like the content; a spinner appears only inside a button or for the full-screen auth check.
- Transitions are 150ms ease-out on color and border, 200ms for a modal or drawer entering. No bounce, pulse or scale effects; no theme-change transition on body.

## Voice

- Speak to the teacher as "you"; the product is "Aalo". Name things as the teacher does: worksheet, chapter, class, mock test - never "Qlist" or "item".
- Buttons are verb plus noun: "New worksheet", "Add student", "Publish". Confirmations repeat the verb: "Delete worksheet".
- Empty states say what is missing here and what to do: "No worksheets in this chapter yet."
- Errors say what happened and how to fix it: "Could not save. Check your connection and try again."
- Dates are short and relative when recent: "2 hours ago", "Yesterday", "3 Oct".

## Iconography

- Icons are lucide (`lucide-react`), outline, 2px stroke, round caps: 16px inline and in buttons, 18px in the sidebar, 24px in empty-state tiles. They take the text color of their context (`color-fg-tertiary` at rest).
- An icon-only button always has an `aria-label` and a Tooltip.
- The sparkles icon is reserved for AI features. The star is the pinned marker. Folder icons take their subject label's color at full strength on a 13% tint of it.
- No emoji as icons, no filled or two-tone icon sets, no colored icon tiles beside page titles.

## Logo

- The logo is the "aalo" wordmark in round-capped strokes with an amber sun rising behind the "o" - a light coming up (Aalo means light).
- Use `design_system/logo/aalo-logo.svg` (ink letters) on light surfaces and `design_system/logo/aalo-logo-light.svg` (white letters) on dark ones. `design_system/logo/aalo-app-icon.svg` (also `src/app/icon.svg`) is the "o" and sun on a `brand-ink` tile for favicons, app icons and social cards.
- In the product, use `AaloLockup`: the mark at 26px, an 8px gap, the wordmark at 22px in `color-fg-primary`. The strokes take `color-fg-primary`; the point is always `brand-amber`.
- Clear space is half the mark's height on every side. Minimum size: 16px for the mark alone, 72px wide for the lockup. Never recolor the amber point, add a tile behind the ink version, or set the wordmark in another face.

## Building a page

Pick the template from `pages.md` and compose it from components - PageHeader, ContextPanel, Inspector, StatStrip, Toolbar, PillTabs, Card, DocCard, ContentRow, DataTable, StatCard, EmptyState, Modal, Menu. `pages.md` maps every route in the app to its template.
