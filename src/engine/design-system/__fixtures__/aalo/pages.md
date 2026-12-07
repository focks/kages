# Pages

Every route uses one of seven templates. Each template has a live preview in the hosted design system (Components, Pages group); the clickable prototype shows them working together.

## The templates

| Template | Structure | Width | Ground |
|---|---|---|---|
| **PageDashboard** (Home) | One focused column, nothing beside it: a greeting; the Next up card (the single most urgent task, its progress, one primary button); Today (at most four timed rows, each with one link); Pick up where you left off (three DocCards); one quiet line of totals with a link to Classes | 840px | `color-bg-secondary` |
| **PageLibrary** | Rail, then the ContextPanel (class picker, All, Pinned, subjects with their chapters, New chapter; Archive and Trash in its footer), then the work column: chapter title with Print and New worksheet, a toolbar (search, Published/Drafts filter, grid/list), and DocCards. Clicking a card selects it and opens the Inspector on the right; double-click or Open in editor goes to the editor | work column up to `page-max` |
| **PageDetail** | Rail, then the ContextPanel listing every class with the open class's sections (Overview, Students, Assignments, Attendance, Syllabus, Analytics, Settings) nested under it - no tab row; the work column with title, actions, StatStrip, toolbar (search, Everyone / Needs attention) and DataTable. Clicking a student opens the Inspector with their numbers, recent work and actions | work column up to `page-max` |
| **PageSettings** | Rail, then the ContextPanel of sections (General, Members, Labels, AI review, Notifications; Danger zone in red at the foot), then form cards, each with its own Save | forms up to 720px |
| **PageEditor** | No sidebar. 56px top bar (back, title, status, save state, actions, one primary); centered sheet; optional 320px right panel | sheet 720px | `color-bg-secondary`, sheet on `color-surface-primary` |
| **PageAuth** | Logo; one 400px card; `control-lg` fields; one full-width primary | `auth-max` | `color-bg-secondary` |
| **PagePublic** | Logo top bar; reading column; `display-lg` title; `control-lg` actions | `reading-max` | `color-bg-primary` |

## Route by route

| Route | Template | What changes from today |
|---|---|---|
| `/dashboard` | PageDashboard | Add a PageHeader (none today). Ground is `bg-primary` - move to the canvas. Becomes Home. Stat tiles, the two recents cards and header buttons all go. The page answers one question - what should I do now - with the Next up card, then today's schedule and three recent worksheets. Totals shrink to a single line at the bottom; creating things lives on the rail's New button. |
| `/dashboard/worksheets`, `/mocktests`, `/quizzes`, `/questions` | PageLibrary | Width `max-w-7xl` to `page-max`. Class tabs and label groups move into the ContextPanel beside the rail. ContentCard (`p-6`, `text-lg`, seven visible icon buttons) becomes DocCard in grid view and a one-line row in list view, with no inline row actions: selecting one opens the Inspector, which holds every action. Toolbar on one 36px line. Archive and Trash move to the ContextPanel footer. |
| `/dashboard/settings?tab=members` | PageSettings | Members lists each person's workspace role in a select (Admin, Teacher, Member). For a platform super admin the select also offers **Super admin** (with a ConfirmDialog, since it applies to every workspace), super admins carry a green Badge, and a "Work in another workspace" card at the foot opens any workspace. While working in someone else's workspace a one-line amber bar shows on every dashboard page with "Back to my workspace". There is no Admin item in the rail. |
| `/dashboard/settings?tab=resources` | PageSettings | Resources (the workspace image library) is a Settings section, not a rail item: it is used occasionally, so it sits with the workspace's other housekeeping. The section widens to `page-max` for the image grid. `/dashboard/resources` redirects here. |
| `/dashboard/leaderboards` | PageLibrary (no ContextPanel) | PageHeader with the one primary "New leaderboard"; saved leaderboards as one-line rows in a flush Card (title; date, classes, student count; who and when) with a Delete icon button behind ConfirmDialog. EmptyState with the same action while there are none. |
| `/dashboard/leaderboards/edit?id=` | PageEditor on the dashboard shell | Breadcrumb back to Leaderboards; PageHeader with save state and the one primary "Save" (Cmd/Ctrl+S). Field row (exam title, date, class or batch), the marks grid (DataTable with an input per cell, Total last), Edit subjects in a disclosure, secondary "Generate result sheet", then the ResultSheet with an outline "Export" Menu (PDF, PNG, CSV). See `components/ResultSheet.md`. |
| `/dashboard/mlc` | PageLibrary (no ContextPanel) | Super admins only. PageHeader "MLC <year>" with the one primary "New season" (a Modal asking the year: next year by default, or a past year to add its rank list). Below it a season Select ("MLC 2027 · Draft"), a status Badge and PillTabs: **Applications** (StatStrip of totals per class, a by-block line, class PillTabs, search, Download CSV, the table), **Rank list** (StatStrip, paste or upload CSV with a line-numbered error Alert, Edit rows, Publish / Unpublish and replacing a list behind ConfirmDialog), **Settings** (one form card: Draft/Open/Closed, exam date, last date to apply, centre, classes, birth cutoff with its exact wording, prize text; opening confirms the facts and names the season it closes). Season and tab live in `?season=&tab=`. |
| `/dashboard/classes` | PageLibrary | Interactive Cards in a 3-column grid, each with student count and a progress bar. Its hand-rolled empty state becomes EmptyState. |
| `/dashboard/classes/compare` | PageDetail | DataTable for the comparison; breadcrumb back to Classes. |
| `/dashboard/classes/[id]` and its `students`, `assignments`, `attendance`, `syllabus`, `analytics`, `settings` | PageDetail | The class layout renders the ContextPanel (all classes, with this class's sections nested under it) in place of the tab row; child pages render the work column only (settings and progress render a second PageHeader today). Selecting a student opens the Inspector. Students, submissions and attendance share DataTable. Analytics opens with StatCards. |
| `/dashboard/classes/[id]/syllabus/[syllabusId]` | PageDetail | Replace its own `text-xl` h1 with PageHeader and breadcrumbs. |
| `/dashboard/classes/[id]/students/[studentId]/progress` | PageDetail | Breadcrumbs Classes, class, student; StatCards then DataTable. |
| `/dashboard/assignments/[id]`, `/attendance/[id]` | PageDetail | Already on PageHeader at `max-w-6xl` - only tokens and components change. |
| `/dashboard/settings` | PageSettings | The 1,394-line single page with a raw `text-2xl` h1 at `max-w-4xl` splits into sections (General, Members, Labels, AI review, Notifications, Danger zone) listed in the ContextPanel, each a card with its own Save. |
| `/dashboard/profile` | PageSettings | Same form cards at `reading-max`. |
| `/dashboard/worksheets/edit`, `/mocktests/edit`, `/quiz-editor`, `/quizzes/edit`, `/questions/edit` | PageEditor | One top bar pattern for all editors: back arrow, title, status Badge, save state, then icon buttons, the `ai` Review button and one primary (Publish or Save). The review, version-history and members panels share the 320px right panel. Quiz and question editors use PageHeader plus a `max-w-5xl` / `max-w-6xl` column today - move them to the editor shell. |
| `/dashboard/quizzes/preview`, `/quizzes/export` | PageEditor | Preview and export are modes of the editor: same top bar, sheet centered, print options in the right panel. |
| `/login`, `/register`, `/reset-password/[token]`, `/invite/[token]`, `/invite/[token]/accept` | PageAuth | Replace the "H" letter tile with the lamp-A lockup. Title to Lexend 24px inside the card (today a `text-3xl` h2 outside it plus a second "Welcome back" title inside). `control-lg` fields. |
| `/assignment/[token]`, `/class/[token]`, `/worksheet/[token]`, `/mocktest/[token]`, leaderboard | PagePublic | The largest change. These pages run their own purple theme (`from-indigo-950 via-purple-950 to-slate-950` gradients, blurred blobs, glass cards, `text-purple-*`). Rebuild them on the tokens so a shared link looks like Aalo. Leaderboard rank colors become `brand-amber` for the top three markers and neutral for the rest. |
| `/`, `/about` | Marketing | `display-xl` headline (Lexend 600, not Inter 800 at `text-7xl`), `body-lg` copy, sections at `space-16`, content at 960px. One primary CTA per section. |
| `/theme-demo` | Remove | This system replaces it. |
| `error.tsx`, `not-found.tsx`, `dashboard/loading.tsx` | EmptyState / Skeleton | Errors and 404 use EmptyState centered on the canvas; loading uses Skeletons in the page's own layout in place of the centered spinner on `bg-primary`. |

## UX rules that apply on every page

- **The primary action lives in the PageHeader, top right, and nowhere else.** The EmptyState repeats it only while the list is empty.
- **Titles carry context.** Inside a chapter or class the h1 is its name; breadcrumbs show the way back. No back-arrow links floating in the content.
- **Destructive actions sit in the row's "more" menu and always go through ConfirmDialog.** Delete means move to Trash; say so in the dialog.
- **Feedback is a Toast with Undo** for save, archive, trash and duplicate. Errors that block a form are an Alert at the top of the form.
- **Three layers, left to right.** The rail picks the section, the ContextPanel picks the place inside it (chapter, class section, settings section), the work column shows the list, and the Inspector shows the one selected item. Home and the editors have no ContextPanel.
- **Look, then act.** One click selects and shows details in the Inspector; double-click, Enter or the Inspector's primary button opens the item. Row actions live in the Inspector, not on every card.
- **Navigation.** The rail carries a word under every icon and a New button on top, so nobody has to learn what an icon means.
- **Plain words.** Home, Tests, New, Grade, Print - one everyday word where it exists. Say what will happen on the button, and confirm what happened in a toast.
- **Mobile.** Sidebar becomes a drawer; the top bar shows the logo; controls are `control-lg`; row actions are always visible; Toolbar search takes its own row; modals become bottom sheets.
- **Keyboard.** Every interactive element shows the focus ring. Esc closes the topmost overlay. Icon-only buttons have labels.
