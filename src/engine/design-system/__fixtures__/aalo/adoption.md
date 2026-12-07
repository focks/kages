# Adoption

What the audit of the codebase found, and the order to bring it onto this system.

## What was not uniform

| Area | Found in `src/app` and `src/components` | Now |
|---|---|---|
| Brand color | UI primary is Tailwind sky `#0284c7`; unrelated to the logo's colors | Ink for action (amber in dark), an amber tint for the current place, blue for links only; green, orange and purple each have one job |
| Page ground | Pages alternate between `bg-primary` and `bg-secondary`, sometimes within one route's loading and loaded states | Canvas is always `color-bg-secondary` |
| Page width | `max-w-3xl`, `4xl`, `5xl`, `6xl` and `7xl` all in use | `page-max` and `reading-max` |
| Page title | PageHeader in 22 files, raw h1 elsewhere; sizes from `text-xl` to `text-3xl`, bold; a white band with a rule under it | PageHeader everywhere, on the canvas with no band; `title-page` |
| Blue fills | Active nav item, active pill and primary button are all solid primary, competing in one view | Only the primary button is solid (ink); nav is the amber tint, the selected pill a raised neutral |
| Buttons | 542 raw `<button>` against 155 `<Button>`; paddings from `px-3 py-2` to `px-6 py-3`; shadows on some | One Button, three heights |
| Form controls | 122 raw inputs against 121 from `ui/`; heights differ within one toolbar; fields shift 1px up on focus | One Field height per row; no movement |
| Overlays | 41 files build their own `fixed inset-0` overlay; 23 use Modal or ConfirmDialog | Modal for all |
| Radius | Six values: `rounded`, `md`, `lg`, `xl`, `2xl`, `3xl` | Three plus full |
| Shadow | Five levels, `shadow-2xl` used 32 times | Three, floating things only |
| Type size | `text-[8px]`, `[9px]`, `[10px]`, `[11px]`, `[13px]` (65 uses) under the scale | 11px floor, `caption` for content |
| Hard-coded color | 361 gray utilities, 77 purple, plus red, yellow, blue, green, emerald, amber; about 100 hex literals | Tokens only |
| Dark surfaces | `surface-secondary` is lighter than `surface-primary` but the canvas is darker; elevation reads inconsistently | Canvas darkest, each surface step lighter |
| Dark primary | Light sky fills with `text-white` labels fall under 3:1 | `color-interactive-primary` keeps white at 4.8:1; `color-fg-accent` for blue text |
| Public pages | A separate purple gradient-and-glass theme | Same tokens as the app |
| Fonts | `display` family names Cal Sans, which is never loaded | Lexend, loaded beside Inter and JetBrains Mono |
| Logo | A letter "H" tile on login, a Sparkles tile in the mobile header | The new lamp-A lockup |

## Token names

The CSS variable names in `src/styles/globals.css` are kept, so replacing the values in `:root` and `.dark` re-skins every component that already uses them. Added variables: `--color-fg-on-primary`, `--color-fg-accent`, `--color-fg-accent-strong`, `--color-interactive-primary-subtle`, `--color-surface-raised`, `--color-feedback-error-solid`, `--color-ai`, `--color-ai-bg`, the five `--brand-*`, and the spacing, radius, shadow, size and z-index scales.

One value changes meaning: `--color-border-secondary` is now the 3:1 control border. Cards that use it for a decorative outline should move to `--color-border-primary`.

## Order of work

Status as of the first redesign pass (October 2026). Tick items off here as they land.

1. **Tokens** - done. `globals.css` holds the light and dark values and the new variables; `ThemeProvider` no longer writes colors inline, so the stylesheet is the single source. `tokens.ts` mirrors the semantic colors for JS. Lexend is loaded; the focus jump, sidebar shadows and body color transition are gone.
2. **Primitives** - mostly done. `variants.ts` (Button, Input, Card, Badge with `tone`, Alert), `PillTabs`, `Modal`, `ConfirmDialog`, `EmptyState`, `Toast` and its provider follow the system. Still to do: replace `text-white` on primary fills with `text-[var(--color-fg-on-primary)]` across feature components (dark mode puts ink text on amber).
3. **Shell** - done. Labelled icon rail (`DashboardSidebar`) with a New menu and an account menu, mobile drawer, `AaloLockup` in the mobile bar and public nav, `PageHeader` on the canvas.
4. **Home** - done. `/dashboard` is the focused column from `pages.md`; `/api/v1/dashboard` adds `graded_count` per assignment and `recent_worksheets`.
5. **Shared blocks** - partly done. `ContextPanel` and `Inspector` exist in `src/components/layout/`; `ContentCard` is now a selectable DocCard (grid and list) and `DashboardToolbar` the one-row Toolbar. Still to do: a shared StatStrip and DataTable, every `*Modal.tsx` onto Modal.
6. **Pages** - Worksheets and Tests (shared `ContentDashboardPage`) and the class layout with the Students section and its Inspector are done; the old ChaptersView, ChapterSidebar, ArchivePanel and SubjectCreateModal were removed. Workspace settings now use the ContextPanel with sections (General, Members, Subjects, AI access, Activity). Next: the other class sections (assignments, attendance, syllabus, analytics restyled inside the new layout), the student progress page, editors, auth, public pages.
7. **Guard** - to do. An ESLint rule that rejects Tailwind palette classes and hex literals under `src/app` and `src/components`.

## Added since the audit

- **Leaderboard** (`/dashboard/leaderboards`) is built on the system: PageHeader, Field-height controls, a DataTable-style marks grid, a Menu for picking classes, one primary per view. Its printable `ResultSheet` keeps a separate deep-blue palette (`result-sheet-*` tokens) because it is a document parents receive, not app UI - see `components/ResultSheet.md`.

## Not covered here

The full Tailwind palette scales in `themes.ts` (orange through rose) are not part of the system and should not be used in new code. The animation keyframes in `tailwind.config.ts` are unused (Tailwind 4 reads no config file here). `crop.css` and the print layouts (`AcademicPrintLayout`, `PrintableQuizWorksheet`) follow paper rules of their own. Label colors come from the picker palette in `ChapterFormModal.tsx`.
