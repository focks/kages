# Kages Core (core@1.27.0)

Neutral lattice system. The base every other system extends.

## Named rules

Signature: Neutral lattice: structure from spacing steps and declared props, never from decoration.

- **One Primary Per Region** — Give each region one primary button and label every button with a verb. Two primaries ask the reader to guess which action matters; a noun label hides what pressing does.
- **Cards Earn Their Keep** — A card groups one topic. Never nest cards, and never wrap every section in one. Containers inside containers add depth and noise; spacing and headings already group content. (checked by lint: nested-sections)
- **Steps, Not Pixels** — Set layout with declared props and token spacing steps; never write pixel values. Tokens keep every system and theme coherent; pixel values pin one rendering.
- **Bind, Don't Copy** — Feed numbers and text from data and state with expressions instead of retyping them. A retyped figure drifts from its source and cannot respond to filters.
- **Navigation Fits The Shape** — Use a sidebar for 3–9 persistent sections and tabs for 2–6 sibling views; omit both when the page reads straight through. Navigation is optional; extra chrome on a short page costs more than it helps.
- **Wire Every Control** — Every button, form and modal needs a handler or a command that reaches it. A control that does nothing teaches readers the page is broken. (checked by lint: dead-button, form-unwired, modal-unreachable)
- **Describe The Picture** — Give every image alt text and every chart a label that states what it shows. Assistive technology and screenshots depend on the label; a bare chart says nothing to them.

---
system: core
version: 1.27.0
tokens:
  colors:
    paper: { light: "#f4f2ec", dark: "#141513" }
    surface: { light: "#fffdf8", dark: "#1c1e1b" }
    sunken: { light: "#ebe7de", dark: "#232521" }
    line: { light: "#dcd6ca", dark: "#343730" }
    line-control: { light: "#857e6f", dark: "#7f8377" }
    ink: { light: "#1c1d1a", dark: "#edebe4" }
    ink-muted: { light: "#595b53", dark: "#a6a89e" }
    accent: { light: "#9c4a17", dark: "#e6904f" }
    accent-ink: { light: "#fffdf8", dark: "#1c1208" }
    accent-soft: { light: "#f3e2d2", dark: "#3b2818" }
    wire: { light: "#1f6a70", dark: "#6cc0c4" }
    wire-soft: { light: "#d9ecec", dark: "#173537" }
    success: { light: "#2f6b45", dark: "#7cc493" }
    danger: { light: "#b0281f", dark: "#f0857b" }
    danger-soft: { light: "#f8dcd8", dark: "#3f1d1a" }
    focus: { light: "#1f6a70", dark: "#6cc0c4" }
  type:
    core-display: { family: display, size: 40px, line: 44px, weight: 700, tracking: -0.02em }
    core-title: { family: display, size: 22px, line: 28px, weight: 650 }
    core-heading: { family: sans, size: 16px, line: 22px, weight: 600 }
    core-body: { family: sans, size: 14px, line: 20px, weight: 400 }
    core-label: { family: sans, size: 12px, line: 16px, weight: 500, tracking: 0.01em }
    core-code: { family: mono, size: 12.5px, line: 18px, weight: 400 }
  spacing:
    1: 4px
    2: 8px
    3: 12px
    4: 16px
    6: 24px
    8: 32px
  radius:
    sm: 3px
    md: 5px
    lg: 8px
  shadow:
    pop: { light: "0 6px 20px rgba(28,29,26,0.14), 0 1px 2px rgba(28,29,26,0.10)", dark: "0 8px 24px rgba(0,0,0,0.5)" }
  motion:
    duration-fast: 120ms
    duration-base: 180ms
    duration-slow: 280ms
    ease-out: "cubic-bezier(0.22, 1, 0.36, 1)"
    ease-inout: "cubic-bezier(0.65, 0, 0.35, 1)"
---

# Kages Core

## Overview

Neutral lattice system. The base every other system extends.

**Signature move.** Neutral lattice: structure from spacing steps and declared props, never from decoration.

## Colour

| Role | light | dark | Use |
| --- | --- | --- | --- |
| `paper` | `#f4f2ec` | `#141513` | Page ground behind every block. |
| `surface` | `#fffdf8` | `#1c1e1b` | Raised blocks: cards, inputs, menus, tables. |
| `sunken` | `#ebe7de` | `#232521` | Recessed regions: sidebar, table header, tinted cards. |
| `line` | `#dcd6ca` | `#343730` | Hairline dividers and card borders (decorative, not a control edge). |
| `line-control` | `#857e6f` | `#7f8377` | Edges of interactive controls (3:1 on surface). |
| `ink` | `#1c1d1a` | `#edebe4` | Primary text and icons on paper/surface/sunken. |
| `ink-muted` | `#595b53` | `#a6a89e` | Secondary text, labels, captions (4.5:1 on paper/surface). |
| `accent` | `#9c4a17` | `#e6904f` | Primary actions and the active nav item marker. The identity colour. |
| `accent-ink` | `#fffdf8` | `#1c1208` | Text on an accent fill. |
| `accent-soft` | `#f3e2d2` | `#3b2818` | Selected-row and active-item tint; ink text sits on it. |
| `wire` | `#1f6a70` | `#6cc0c4` | References and links between blocks: focus rings, ref highlights, links. |
| `wire-soft` | `#d9ecec` | `#173537` | Tint behind wire-coloured badges. |
| `success` | `#2f6b45` | `#7cc493` | Positive deltas and success text. |
| `danger` | `#b0281f` | `#f0857b` | Destructive buttons, negative deltas, errors. |
| `danger-soft` | `#f8dcd8` | `#3f1d1a` | Error banners and danger badges; ink text sits on it. |
| `focus` | `#1f6a70` | `#6cc0c4` | Focus ring on every interactive control. |

Declared contrast pairs (WCAG 2.x):

| Text | On | Purpose | Need | light | dark |
| --- | --- | --- | --- | --- | --- |
| `ink` | `paper` | body text on the page | 4.5:1 | 15.13:1 pass | 15.36:1 pass |
| `ink` | `surface` | body text on cards, inputs, menus | 4.5:1 | 16.66:1 pass | 14.07:1 pass |
| `ink` | `sunken` | body text on recessed regions | 4.5:1 | 13.72:1 pass | 12.96:1 pass |
| `ink-muted` | `paper` | secondary text on the page | 4.5:1 | 6.16:1 pass | 7.60:1 pass |
| `ink-muted` | `surface` | secondary text on cards | 4.5:1 | 6.78:1 pass | 6.97:1 pass |
| `ink-muted` | `sunken` | secondary text on recessed regions | 4.5:1 | 5.59:1 pass | 6.42:1 pass |
| `accent-ink` | `accent` | label on a filled accent button | 4.5:1 | 6.07:1 pass | 7.43:1 pass |
| `accent` | `paper` | links and accent text on the page | 4.5:1 | 5.51:1 pass | 7.39:1 pass |
| `accent` | `surface` | links and accent text on cards | 4.5:1 | 6.07:1 pass | 6.77:1 pass |
| `accent` | `sunken` | code keywords on recessed code blocks | 4.5:1 | 5.00:1 pass | 6.23:1 pass |
| `success` | `sunken` | code strings on recessed code blocks | 4.5:1 | 5.14:1 pass | 7.49:1 pass |
| `ink` | `accent-soft` | text on soft accent fills | 4.5:1 | 13.40:1 pass | 11.72:1 pass |
| `danger` | `surface` | error text | 4.5:1 | 6.52:1 pass | 6.67:1 pass |
| `ink` | `danger-soft` | text on soft danger fills | 4.5:1 | 13.08:1 pass | 12.56:1 pass |
| `success` | `surface` | success text | 4.5:1 | 6.24:1 pass | 8.13:1 pass |
| `line-control` | `paper` | input and control borders on the page | 3:1 | 3.60:1 pass | 4.72:1 pass |
| `line-control` | `surface` | input and control borders on cards | 3:1 | 3.96:1 pass | 4.33:1 pass |
| `focus` | `paper` | keyboard focus ring on the page | 3:1 | 5.59:1 pass | 8.70:1 pass |
| `focus` | `surface` | keyboard focus ring on cards | 3:1 | 6.16:1 pass | 7.97:1 pass |
| `wire` | `paper` | diagram and wire strokes | 3:1 | 5.59:1 pass | 8.70:1 pass |
| `ink` | `wire-soft` | text on soft wire fills | 4.5:1 | 13.84:1 pass | 11.00:1 pass |

## Typography

| Style | Size / line | Weight | Face | Use |
| --- | --- | --- | --- | --- |
| `core-display` | 40px / 44px | 700 | display | Artifact title on a cover or empty state. |
| `core-title` | 22px / 28px | 650 | display | text variant=title; one per region. |
| `core-heading` | 16px / 22px | 600 | sans | Card titles, text variant=heading. |
| `core-body` | 14px / 20px | 400 | sans | Default block text, inputs, table cells. |
| `core-label` | 12px / 16px | 500 | sans | Field labels, stat labels, nav badges. |
| `core-code` | 12.5px / 18px | 400 | mono | Block ids, refs ($block, $state), contract snippets. |

## Layout and spacing

| Step | Value | Use |
| --- | --- | --- |
| `space-1` | 4px | Icon-to-label gap; stack gap=1. |
| `space-2` | 8px | Control inner gaps; stack gap=2. |
| `space-3` | 12px | Control padding; stack gap=3. |
| `space-4` | 16px | Card padding (Core); default stack gap. |
| `space-6` | 24px | Between sections of a view; Atelier card padding. |
| `space-8` | 32px | Shell main padding; stack gap=8. |

## Elevation and shape

| Radius | Value | Use |
| --- | --- | --- |
| `sm` | 3px | badges, nav monograms. |
| `md` | 5px | buttons, inputs, dropdown menu. |
| `lg` | 8px | cards, shell panels. |

Shadow `shadow-pop`: dropdown menus and popovers only. Light `0 6px 20px rgba(28,29,26,0.14), 0 1px 2px rgba(28,29,26,0.10)`.

## Motion

| Token | Value | Use |
| --- | --- | --- |
| `motion-duration-fast` | 120ms | Small state changes: a chevron turning, a thumb sliding. |
| `motion-duration-base` | 180ms | Panels and navigation opening or collapsing. |
| `motion-duration-slow` | 280ms | Larger reveals; use sparingly. |
| `motion-ease-out` | cubic-bezier(0.22, 1, 0.36, 1) | Default: starts quickly and settles, from an already-visible state. |
| `motion-ease-inout` | cubic-bezier(0.65, 0, 0.35, 1) | Movement between two resting positions. |

## Components

91 roles: shell→core/shell@1.0.0, sidebar→core/sidebar@1.2.0, dropdown→core/dropdown@1.3.0, tabs→core/tabs@1.0.0, button→core/button@1.1.0, text-input→core/text-input@1.0.0, card→core/card@1.0.0, stack→core/stack@1.0.0, text→core/text@1.0.0, badge→core/badge@1.0.0, stat→core/stat@1.0.0, table→core/table@1.1.0, page→core/page@1.0.0, section→core/section@1.1.0, grid→core/grid@1.0.0, split→core/split@1.0.0, image→core/image@1.0.0, code→core/code@1.1.0, list→core/list@1.0.0, divider→core/divider@1.0.0, textarea→core/textarea@1.0.0, slider→core/slider@1.0.0, checkbox→core/checkbox@1.0.0, bar-chart→core/bar-chart@1.2.0, composition→core/composition@1.0.0, link→core/link@1.0.0, rich-text→core/rich-text@1.1.0, text-field→core/text-field@1.1.0, number-input→core/number-input@1.1.0, date-input→core/date-input@1.1.0, choice→core/choice@1.1.0, multiselect→core/multiselect@1.1.0, form→core/form@1.0.0, scene→core/scene@1.1.0, diagram→core/diagram@1.6.0, line-chart→core/line-chart@1.3.0, scatter-chart→core/scatter-chart@1.3.0, area-chart→core/area-chart@1.3.0, donut-chart→core/donut-chart@1.3.0, gauge→core/gauge@1.2.0, sparkline→core/sparkline@1.2.0, heatmap→core/heatmap@1.3.0, alert→core/alert@1.0.0, accordion→core/accordion@1.0.0, stepper→core/stepper@1.0.0, timeline→core/timeline@1.0.0, modal→core/modal@1.0.0, switch→core/switch@1.0.0, combobox→core/combobox@1.0.0, tree→core/tree@1.0.0, data-grid→core/data-grid@1.0.0, kanban→core/kanban@1.0.0, calendar→core/calendar@1.0.0, carousel→core/carousel@1.0.0, markdown→core/markdown@1.0.0, math→core/math@1.0.0, deck→core/deck@1.0.0, slides→core/slides@1.0.0, slide→core/slide@1.0.0, combo-chart→core/combo-chart@1.2.0, stacked-bar-chart→core/stacked-bar-chart@1.2.0, funnel-chart→core/funnel-chart@1.2.0, treemap→core/treemap@1.2.0, sankey→core/sankey@1.2.0, map→core/map@1.1.0, tab-panel→core/tab-panel@1.0.0, code-tabs→core/code-tabs@1.0.0, anchor→core/anchor@1.0.0, toc→core/toc@1.0.0, video→core/video@1.0.0, youtube→core/youtube@1.0.0, audio→core/audio@1.0.0, glossary→core/glossary@1.0.0, references→core/references@1.0.0, gallery→core/gallery@1.0.0, date-range→core/date-range@1.0.0, file-upload→core/file-upload@1.0.0, guide→core/guide@1.1.0, disclosure→core/disclosure@1.0.0, canvas→core/canvas@1.1.0, histogram-chart→core/histogram-chart@1.1.0, box-plot→core/box-plot@1.1.0, waterfall-chart→core/waterfall-chart@1.1.0, small-multiples→core/small-multiples@1.1.0, csv-import→core/csv-import@1.0.0, source-status→core/source-status@1.0.0, boundary-diagram→core/boundary-diagram@1.2.0, html→core/html@1.0.0, diff→core/diff@1.0.0, copy→core/copy@1.0.0, motion-preview→core/motion-preview@1.0.0.

## Named rules

- **One Primary Per Region** — Give each region one primary button and label every button with a verb. Two primaries ask the reader to guess which action matters; a noun label hides what pressing does.
- **Cards Earn Their Keep** — A card groups one topic. Never nest cards, and never wrap every section in one. Containers inside containers add depth and noise; spacing and headings already group content. (lint: nested-sections)
- **Steps, Not Pixels** — Set layout with declared props and token spacing steps; never write pixel values. Tokens keep every system and theme coherent; pixel values pin one rendering.
- **Bind, Don't Copy** — Feed numbers and text from data and state with expressions instead of retyping them. A retyped figure drifts from its source and cannot respond to filters.
- **Navigation Fits The Shape** — Use a sidebar for 3–9 persistent sections and tabs for 2–6 sibling views; omit both when the page reads straight through. Navigation is optional; extra chrome on a short page costs more than it helps.
- **Wire Every Control** — Every button, form and modal needs a handler or a command that reaches it. A control that does nothing teaches readers the page is broken. (lint: dead-button, form-unwired, modal-unreachable)
- **Describe The Picture** — Give every image alt text and every chart a label that states what it shows. Assistive technology and screenshots depend on the label; a bare chart says nothing to them.

## Do and don't

Do: follow the named rules above.

Don't:
- Using a button to show state (core/button)
- Cards inside cards (core/card)
- Pixel values; gap is a spacing step (core/stack)
- More than 6 in a row (core/stat)
- Long documents; that is a Docs artifact (core/text)
- More than 9 items; put nested content in tabs instead (core/sidebar)
- Top-level navigation (that is the sidebar's job) (core/tabs)
- Nesting shells (core/shell)

## Known issues

None: contrast pairs pass; colour tokens document usage.

# Kages Core 1.27.0 (core)
Neutral lattice system. The base every other system extends.
Any catalog block can be the root. Choose the shape from the content: page for reading/wide/full canvases, section for heroes or chapters, grid for collections, split for two panes, stack for local flow. Navigation is optional; tabs may be primary navigation and sidebars suit persistent workspace navigation.

- shell → core/shell@1.0.0 [kages/shell@1] App frame with sidebar, header and main regions.
  props:  · slots: sidebar, header, main
  use: Optional workspace frame with sidebar, header and main regions. Omit sidebar when it is not useful; page is another root choice. · avoid: Nested workspace shells.
- sidebar → core/sidebar@1.2.0 [kages/nav@1] Collapsible navigation list; one active item.
  props: title:string, items*:array, value:string · events: select, toggle · outputs: value, collapsed · commands: toggle, collapse, expand
  use: Primary navigation between 3–9 sections. Bind `value` to a state key and read it from content blocks with `visible`. · avoid: More than 9 items; put nested content in tabs instead.
- dropdown → core/dropdown@1.3.0 [kages/select@1] Pick exactly one value from a short list.
  props: label:string, options*:array, value:string, placeholder:string, disabled:boolean · events: change · outputs: value · commands: clear
  use: Any single choice; scales to long option lists. · avoid: Two options — use a button pair.
- tabs → core/tabs@1.0.0 [kages/tabs@1] Switch between sibling views.
  props: tabs*:array, value:string · events: change · outputs: value
  use: Switch between sibling views, including primary navigation when it fits the artifact.
- button → core/button@1.1.0 [kages/button@1] Trigger one action.
  props: label*:string, variant:primary|secondary|quiet|danger, size:md|sm, disabled:boolean · events: click
  use: One primary per region; labels are verbs. · avoid: Using a button to show state.
- text-input → core/text-input@1.0.0 [kages/text-input@1] Single-line free text.
  props: label:string, value:string, placeholder:string, help:string, inputType:text|email|number|search, disabled:boolean · events: change · outputs: value · commands: clear
  use: Search boxes, names, short answers. · avoid: Choices from a known list — use dropdown.
- card → core/card@1.0.0 [kages/card@1] Titled container for related content.
  props: title:string, subtitle:string, tone:default|sunken · slots: children, actions
  use: Group one topic's content; header actions go in the `actions` slot. · avoid: Cards inside cards.
- stack → core/stack@1.0.0 [kages/stack@1] Lay children out in a row, column or grid.
  props: direction:row|column, gap:0|1|2|3|4|6|8, columns:number, align:string, justify:string, wrap:boolean · slots: children
  use: Local rows and columns. Use grid for responsive collections, split for unequal panes and page for a canvas. · avoid: Undeclared styling; gap is a token spacing step.
- text → core/text@1.0.0 [kages/text@1] A run of text in one type style.
  props: text*:string, variant:display|title|heading|body|muted|caption|code
  use: Headings, short copy and long-form prose. Compose report chapters with sections; use $tpl for state-driven text.
- badge → core/badge@1.0.0 [kages/badge@1] Short status label.
  props: label*:string, tone:neutral|accent|success|danger|wire
  use: Status next to a title or row. · avoid: Interactive filters.
- stat → core/stat@1.0.0 [kages/stat@1] One headline number with context.
  props: label*:string, value*:number|string, format:text|number|currency|percent, delta:number|string, caption:string
  use: 3–4 KPIs in a stack with `columns`. Feed `value` with `$count`/`$sum` over data. · avoid: More than 6 in a row.
- table → core/table@1.1.0 [kages/table@1] Rows of records under typed columns.
  props: columns*:array, rows*:array, empty:string, dense:boolean · events: rowSelect · outputs: rows
  use: Records; bind `rows` to `$filter` over a data source for interactive filtering. format:"code" sets a column in mono for identifiers, field names and types. Cells wrap only between words; a table wider than its column scrolls sideways in its own frame. · avoid: Over ~200 rows without paging.
- page → core/page@1.0.0 [kages/page@1] Sidebar-free page with optional header and footer and a reading, wide or full canvas.
  props: width:reading|wide|full, inset:0|1|2|3|4|6|8, gap:0|1|2|3|4|6|8 · slots: header, children, footer
  use: Choose freely: reading for reports, wide for landing pages, full for tools. Any block may be the root. Navigation is optional.
- section → core/section@1.1.0 [kages/section@1] Editorial or hero region with optional title, prose, content and actions.
  props: title:string, eyebrow:string, description:string, level:1|2|3|4, tone:plain|surface|sunken|accent, inset:0|1|2|3|4|6|8, gap:0|1|2|3|4|6|8, palette:inherit|ocean|mint|violet|amber|rose, scale:standard|hero, backdrop:flat|wash · slots: children, actions
  use: Compose heroes and chapters. Use scale:hero with level:1 for the opening, palette:ocean|mint|violet|amber|rose for a meaningful colour family, tone:accent for a tinted region, and backdrop:wash for a soft gradient. Palette affects the region and its controls in both themes; inherit preserves the workspace design. Reuse colours by meaning. Bind title, description or palette to state for a live result. Avoid a box around every section.
- grid → core/grid@1.0.0 [kages/grid@1] Responsive equal-column grid that fits its container and stacks on narrow canvases.
  props: columns:number, minSize:small|medium|large, gap:0|1|2|3|4|6|8 · slots: children
  use: Use for galleries, feature cards and dashboards; columns is the maximum, minSize controls when columns fit. Children remain in source order.
- split → core/split@1.0.0 [kages/split@1] Two flowing panes with a chosen ratio, stacked in source order on narrow canvases.
  props: ratio:equal|wide-start|wide-end, gap:0|1|2|3|4|6|8 · slots: start, end
  use: Use for side-by-side explanation and interaction, image and prose, or input and output. Does not create a sidebar.
- image → core/image@1.0.0 [kages/image@1] Accessible image with a semantic aspect ratio, fit and optional caption.
  props: src*:string, alt*:string, caption:string, ratio:auto|square|landscape|portrait, fit:cover|contain
  use: Use HTTPS URLs, local / paths or raster data URLs. Provide descriptive alt text; use empty alt only for decoration.
- code → core/code@1.1.0 [kages/code@1] Literal source code or structured text; displayed, never executed.
  props: code*:string, language:string, caption:string, wrap:boolean, highlight:boolean
  use: Display examples, JSON, logs or source. Content remains literal text even when it contains markup. Set language (js, ts, json, sh, py, yaml, sql, go, rust, java, c…) to colour keywords, strings, numbers and comments; unknown languages stay plain, and highlight:false turns it off.
- list → core/list@1.0.0 [kages/list@1] Ordered or unordered prose list.
  props: items*:array, ordered:boolean
  use: Use for instructions, summaries and checklists; items are text, ordered enables numbered steps.
- divider → core/divider@1.0.0 [kages/divider@1] Semantic separator between flowing content regions.
  props:
  use: Separate adjacent topics without wrapping them in cards.
- textarea → core/textarea@1.0.0 [kages/textarea@1] Labelled multiline input with public value and change events.
  props: label*:string, value:string, placeholder:string, help:string, rows:3|5|8|12, disabled:boolean · events: change · outputs: value
  use: Use for notes, drafts and longer answers. Read value or bind it to declared state; change emits {value}.
- slider → core/slider@1.0.0 [kages/slider@1] Labelled numeric range input with a live value.
  props: label*:string, value:number, min:number, max:number, step:number, disabled:boolean · events: change · outputs: value
  use: Use for numeric exploration and simulations; change emits {value}. Native arrow keys adjust by step.
- checkbox → core/checkbox@1.0.0 [kages/checkbox@1] Labelled boolean choice with public checked state.
  props: label*:string, checked:boolean, disabled:boolean · events: change · outputs: checked
  use: Use for independent options; change emits {checked}. Space toggles the native checkbox.
- bar-chart → core/bar-chart@1.2.0 [kages/bar-chart@1] Responsive horizontal bars with accessible labels and numeric values.
  props: label*:string, items*:array, format:text|number|currency|percent, empty:string, interactive:boolean, selected:string, compactValues:boolean, colorBy:uniform|category, colorDomain:array, takeaway:string, unit:string, source:string, updatedAt:string, status:ready|loading|error|stale, statusMessage:string, treatment:plain|inset|bordered · events: select · outputs: selected
  use: Use for comparisons; bind items to data or $map. Values stay visible to assistive technology, including negative values. Use colorDomain:[category labels or series names] in the same order across related charts; category colors remain stable when data order/rank changes. Section palettes do not recolor data. Add takeaway, unit, source and updatedAt for context. status ready|loading|error|stale makes data availability explicit. treatment:plain removes container chrome; inset creates a quiet surface; bordered separates independently usable panels. Use xTicks:integer for ordinal numeric periods on Cartesian plots. height controls Cartesian plot height from 180 to 480px. Range controls are disclosed on demand.
- composition → core/composition@1.0.0 [kages/composition@1] Reusable document-local composition with typed inputs and a public value output.
  props: name*:string, inputs:object, value:string|number|boolean|object|array|null · slots: children · outputs: value
  use: Define doc.compositions[name] with typed inputs, root, blocks, optional output expression and outputType:{type,enum?}. Use $input inside the definition; read instance.value outside. Definitions expand to ordinary installed blocks; never contain HTML or executable code.
- link → core/link@1.0.0 [kages/link@1] Accessible passive link; executable URL schemes are refused.
  props: label*:string, href*:string, newTab:boolean
  use: Use HTTPS/HTTP, local / paths, #anchors or mailto links. Provide meaningful label text.
- rich-text → core/rich-text@1.1.0 [kages/rich-text@1] Structured headings, paragraphs, quotes, lists and inline emphasis without raw HTML.
  props: nodes*:array
  use: nodes kinds: paragraph, heading (level 2/3/4), quote (optional attribution and href), list (items, ordered), code. Prose accepts text or runs [{text,bold?,italic?,code?,href?,cite?}]. A run with cite:"id" and text:"1" is a superscript link to the references item with that id; the number is the item's position. Strings remain literal.
- text-field → core/text-field@1.1.0 [kages/text-field@1] Named text, email or URL field with native form validation.
  props: label*:string, name:string, required:boolean, disabled:boolean, error:string, value:string, kind:text|email|url, help:string, placeholder:string, minLength:number, maxLength:number · events: change · outputs: value
  use: Use inside form with name and required/minLength/maxLength; email and url use browser validity. change emits {value}. Set error to show a field-level message (bind it to a $if over state for custom rules).
- number-input → core/number-input@1.1.0 [kages/number-input@1] Named numeric field with min/max/step validation; empty value is null.
  props: label*:string, name:string, required:boolean, disabled:boolean, error:string, value:number|null, min:number, max:number, step:number · events: change · outputs: value
  use: Use for calculations; an empty field emits null. Set name inside form; change emits {value}.
- date-input → core/date-input@1.1.0 [kages/date-input@1] Named date field with native picker and ISO date output.
  props: label*:string, name:string, required:boolean, disabled:boolean, error:string, value:string, min:string, max:string · events: change · outputs: value
  use: Date values and bounds are YYYY-MM-DD; change emits {value}.
- choice → core/choice@1.1.0 [kages/choice@1] Named radio group with native keyboard navigation and a public selection.
  props: label*:string, name:string, required:boolean, disabled:boolean, error:string, value:string, options*:array · events: change · outputs: value
  use: Use for one option from a short list; options are [{value,label}]. change emits {value}.
- multiselect → core/multiselect@1.1.0 [kages/multiselect@1] Named multiple selection with native keyboard support and array output.
  props: label*:string, name:string, required:boolean, disabled:boolean, error:string, value:array, options*:array · events: change · outputs: value
  use: Use for several choices; options are [{value,label}], value is a string array. change emits {value}.
- form → core/form@1.0.0 [kages/form@1] Native validated form; submit emits named field values as strings or arrays of strings.
  props: label*:string, submitLabel:string, disabled:boolean · slots: children · events: submit
  use: Place named native fields in children. Invalid fields prevent submit. submit emits {values}: string values, duplicate names become arrays. Wire submit to declared state or a host action.
- scene → core/scene@1.1.0 [kages/scene@1] Responsive vector scene assembled from rect/circle/line/path/text geometry and token colors.
  props: label*:string, width:number, height:number, shapes*:array, interactive:boolean, caption:string · events: select
  use: shapes: {kind:rect|circle|line|path|text,id?,label?,x?,y?,width?,height?,radius?,x2?,y2?,d?,text?,size?,fill?,stroke?,strokeWidth?}. Colors: accent, ink, ink-muted, line, surface, sunken, paper, success, danger; no arbitrary SVG attributes. interactive shapes with id emit select {id} and support Enter/Space. label is the accessible name; caption is the visible sentence under the figure saying what to take from it (it replaces the label as the visible caption).
- diagram → core/diagram@1.6.0 [kages/diagram@1] Node and edge diagram with automatic placement or explicit coordinates.
  props: label*:string, nodes*:array, edges:array, interactive:boolean, caption:string, layout:auto|horizontal|vertical|grid|tree|swimlane|sequence, selected:string, empty:string, explore:boolean, collapsedGroups:array · events: select, groupsChange · outputs: selected, collapsedGroups
  use: Explore-only: nine or more nodes the reader searches, zooms and selects (explore:true, selection driving another block). Draw every other figure as a boundary-diagram. nodes [{id,label,group?,palette?}], edges [{from,to,label?,palette?}]. Palettes: inherit,ocean,mint,violet,amber,rose; assign by role and reuse across the page. Directed graphs are layered by edges; cycles use a grid. layout:auto becomes vertical in narrow containers; horizontal,vertical,grid are explicit. Full nodes support click/Enter/Space when interactive:true; select emits {id} and selected is public. Bind selected and a detail panel to the same state. group is a short category label. Explicit x/y uses the legacy geometry path (no palettes or selected highlight); use scene for arbitrary geometry. Caption states the takeaway, not just the title. explore:true adds search, fit, zoom, neighbor highlighting and collapsible groups without intercepting wheel input. collapsedGroups is public state; groupsChange emits {groups}. layout:tree is vertical; swimlane groups rows, sequence keeps input order. Group summaries preserve external connections and expand on selection. Connections route through layout gutters. Labels avoid node boxes and other labels; the connection table preserves full text when there is insufficient room. Compact nodes, separated ports and exterior feedback lanes keep the primary flow legible. Selection should reveal a concise supporting explanation. nodes may add detail: one short mono line (a command, protocol or file) under the label. Flows read left to right when every rank fits the container and top to bottom by rank otherwise; give a node a palette only when its colour means something, since that also draws its accent stripe. · avoid: The default figure; small or static flows, architectures, sequences or ERDs.
- line-chart → core/line-chart@1.3.0 [kages/line-chart@1] Responsive numeric X/Y line chart with an accessible data table.
  props: label*:string, items*:array, xLabel:string, yLabel:string, empty:string, colorDomain:array, takeaway:string, unit:string, source:string, updatedAt:string, status:ready|loading|error|stale, statusMessage:string, interactive:boolean, selected:string, rangeControls:boolean, range:object, hiddenSeries:array, xMin:number, xMax:number, yMin:number, yMax:number, xFormat:number|date, yFormat:number|currency|percent, annotations:array, treatment:plain|inset|bordered, xTicks:auto|integer, height:number · events: select, rangeChange, legendChange · outputs: selected, range, hiddenSeries
  use: items [{id?,x,y,label?,series?,lower?,upper?}]. Uses responsive axes, optional supplied uncertainty bounds and reference annotations [{axis:x|y,value,label?}]. xFormat:date interprets numeric milliseconds in UTC. Set xMin/xMax/yMin/yMax for comparable scales. interactive:true selects points and exposes selected; select emits {id,label,x,y,index}. rangeControls:true exposes range {min,max} and rangeChange {min,max} for linked filters. Supply unique IDs for stable identity. colorDomain maps series names to stable colors. Bounds are supplied evidence, never inferred confidence. items: [{x,y,label?}]. Supply sorted x values for ordered paths. Data is available in a keyboard-accessible table. Use colorDomain:[category labels or series names] in the same order across related charts; category colors remain stable when data order/rank changes. Section palettes do not recolor data. Add takeaway, unit, source and updatedAt for context. status ready|loading|error|stale makes data availability explicit. treatment:plain removes container chrome; inset creates a quiet surface; bordered separates independently usable panels. Use xTicks:integer for ordinal numeric periods on Cartesian plots. height controls Cartesian plot height from 180 to 480px. Range controls are disclosed on demand.
- scatter-chart → core/scatter-chart@1.3.0 [kages/scatter-chart@1] Responsive numeric X/Y scatter plot with an accessible data table.
  props: label*:string, items*:array, xLabel:string, yLabel:string, empty:string, colorDomain:array, takeaway:string, unit:string, source:string, updatedAt:string, status:ready|loading|error|stale, statusMessage:string, interactive:boolean, selected:string, rangeControls:boolean, range:object, hiddenSeries:array, xMin:number, xMax:number, yMin:number, yMax:number, xFormat:number|date, yFormat:number|currency|percent, annotations:array, treatment:plain|inset|bordered, xTicks:auto|integer, height:number · events: select, rangeChange, legendChange · outputs: selected, range, hiddenSeries
  use: items [{id?,x,y,label?,series?,lower?,upper?}]. Uses responsive axes, optional supplied uncertainty bounds and reference annotations [{axis:x|y,value,label?}]. xFormat:date interprets numeric milliseconds in UTC. Set xMin/xMax/yMin/yMax for comparable scales. interactive:true selects points and exposes selected; select emits {id,label,x,y,index}. rangeControls:true exposes range {min,max} and rangeChange {min,max} for linked filters. Supply unique IDs for stable identity. colorDomain maps series names to stable colors. Bounds are supplied evidence, never inferred confidence. items: [{x,y,label?}]. Both axes are numeric; use for correlation and simulations. Use colorDomain:[category labels or series names] in the same order across related charts; category colors remain stable when data order/rank changes. Section palettes do not recolor data. Add takeaway, unit, source and updatedAt for context. status ready|loading|error|stale makes data availability explicit. treatment:plain removes container chrome; inset creates a quiet surface; bordered separates independently usable panels. Use xTicks:integer for ordinal numeric periods on Cartesian plots. height controls Cartesian plot height from 180 to 480px. Range controls are disclosed on demand.
- area-chart → core/area-chart@1.3.0 [kages/area-chart@1] Responsive filled area chart of numeric X/Y data with an accessible data table.
  props: label*:string, items*:array, xLabel:string, yLabel:string, empty:string, colorDomain:array, takeaway:string, unit:string, source:string, updatedAt:string, status:ready|loading|error|stale, statusMessage:string, interactive:boolean, selected:string, rangeControls:boolean, range:object, hiddenSeries:array, xMin:number, xMax:number, yMin:number, yMax:number, xFormat:number|date, yFormat:number|currency|percent, annotations:array, treatment:plain|inset|bordered, xTicks:auto|integer, height:number · events: select, rangeChange, legendChange · outputs: selected, range, hiddenSeries
  use: items [{id?,x,y,label?,series?,lower?,upper?}]. Uses responsive axes, optional supplied uncertainty bounds and reference annotations [{axis:x|y,value,label?}]. xFormat:date interprets numeric milliseconds in UTC. Set xMin/xMax/yMin/yMax for comparable scales. interactive:true selects points and exposes selected; select emits {id,label,x,y,index}. rangeControls:true exposes range {min,max} and rangeChange {min,max} for linked filters. Supply unique IDs for stable identity. colorDomain maps series names to stable colors. Bounds are supplied evidence, never inferred confidence. items: [{x,y,label?}] with sorted x. Use for volume over time; prefer line-chart when several readings overlap. Use colorDomain:[category labels or series names] in the same order across related charts; category colors remain stable when data order/rank changes. Section palettes do not recolor data. Add takeaway, unit, source and updatedAt for context. status ready|loading|error|stale makes data availability explicit. treatment:plain removes container chrome; inset creates a quiet surface; bordered separates independently usable panels. Use xTicks:integer for ordinal numeric periods on Cartesian plots. height controls Cartesian plot height from 180 to 480px. Range controls are disclosed on demand.
- donut-chart → core/donut-chart@1.3.0 [kages/donut-chart@1] Part-to-whole ring chart with a legend, percentages and an accessible data table.
  props: label*:string, items*:array, hole:boolean, empty:string, interactive:boolean, selected:string, colorDomain:array, takeaway:string, unit:string, source:string, updatedAt:string, status:ready|loading|error|stale, statusMessage:string, treatment:plain|inset|bordered · events: select · outputs: selected
  use: items: [{label,value}] with positive values, at most 12 slices. Use for part-to-whole with few categories; use bar-chart to compare many. Set interactive to make slices selectable: select emits {label,value,index} and the public output `selected` is the label (empty = none); filter other blocks with $filter on it. Use colorDomain:[category labels or series names] in the same order across related charts; category colors remain stable when data order/rank changes. Section palettes do not recolor data. Add takeaway, unit, source and updatedAt for context. status ready|loading|error|stale makes data availability explicit. treatment:plain removes container chrome; inset creates a quiet surface; bordered separates independently usable panels. Use xTicks:integer for ordinal numeric periods on Cartesian plots. height controls Cartesian plot height from 180 to 480px. Range controls are disclosed on demand.
- gauge → core/gauge@1.2.0 [kages/gauge@1] Single value on a half-ring scale between a minimum and maximum.
  props: label*:string, value*:number, min:number, max:number, unit:string, tone:accent|success|danger|wire, colorDomain:array, takeaway:string, source:string, updatedAt:string, status:ready|loading|error|stale, statusMessage:string, treatment:plain|inset|bordered
  use: value within min..max (clamped). tone is a token colour. Use for one KPI against a known scale, not for trends. Use colorDomain:[category labels or series names] in the same order across related charts; category colors remain stable when data order/rank changes. Section palettes do not recolor data. Add takeaway, unit, source and updatedAt for context. status ready|loading|error|stale makes data availability explicit. treatment:plain removes container chrome; inset creates a quiet surface; bordered separates independently usable panels. Use xTicks:integer for ordinal numeric periods on Cartesian plots. height controls Cartesian plot height from 180 to 480px. Range controls are disclosed on demand.
- sparkline → core/sparkline@1.2.0 [kages/sparkline@1] Tiny inline trend line for a series of numbers; sits next to a stat or in a table cell.
  props: label*:string, values*:array, tone:accent|success|danger|wire, colorDomain:array, takeaway:string, unit:string, source:string, updatedAt:string, status:ready|loading|error|stale, statusMessage:string, treatment:plain|inset|bordered
  use: values: number[]; no axes. Put beside a stat for trend. Provide a label that states what the series is. Use colorDomain:[category labels or series names] in the same order across related charts; category colors remain stable when data order/rank changes. Section palettes do not recolor data. Add takeaway, unit, source and updatedAt for context. status ready|loading|error|stale makes data availability explicit. treatment:plain removes container chrome; inset creates a quiet surface; bordered separates independently usable panels. Use xTicks:integer for ordinal numeric periods on Cartesian plots. height controls Cartesian plot height from 180 to 480px. Range controls are disclosed on demand.
- heatmap → core/heatmap@1.3.0 [kages/heatmap@1] Row by column matrix whose cell shading shows magnitude, with every value readable as text.
  props: label*:string, rows*:array, columns*:array, values*:array, empty:string, interactive:boolean, selected:object, colorDomain:array, takeaway:string, unit:string, source:string, updatedAt:string, status:ready|loading|error|stale, statusMessage:string, treatment:plain|inset|bordered · events: select · outputs: selected
  use: rows and columns are labels; values[row][column] numbers. Use for intensity across two categories. Missing cells show a dash. interactive makes cells buttons: select emits {row,column,value}; output `selected` is {row,column} or null. Use colorDomain:[category labels or series names] in the same order across related charts; category colors remain stable when data order/rank changes. Section palettes do not recolor data. Add takeaway, unit, source and updatedAt for context. status ready|loading|error|stale makes data availability explicit. treatment:plain removes container chrome; inset creates a quiet surface; bordered separates independently usable panels. Use xTicks:integer for ordinal numeric periods on Cartesian plots. height controls Cartesian plot height from 180 to 480px. Range controls are disclosed on demand.
- alert → core/alert@1.0.0 [kages/alert@1] Inline callout for information, success, warning or danger with an optional title and content.
  props: tone:info|success|warning|danger, title:string, text:string · slots: children
  use: tone info|success|warning|danger; title and text, or children. danger and warning announce immediately.
- accordion → core/accordion@1.0.0 [kages/accordion@1] Stack of headings that each reveal a panel; one open at a time with a public value.
  props: items*:array, value:string · events: change · outputs: value
  use: items: [{id,title,body}]; value is the open id (empty closes all). change emits {value}. Use for FAQs and optional detail.
- stepper → core/stepper@1.0.0 [kages/stepper@1] Ordered progress through named steps; optionally clickable, with the current step public.
  props: label*:string, steps*:array, value:string, interactive:boolean · events: change · outputs: value
  use: steps: [{id,label,description?}]; value is the current id. interactive makes steps buttons; change emits {value}. Wire value to state to drive step content with visible.
- timeline → core/timeline@1.0.0 [kages/timeline@1] Chronological list of events with optional times, descriptions and tone.
  props: label*:string, items*:array
  use: items: [{title,time?,description?,tone?}] in order. Use for history, roadmaps and activity logs.
- modal → core/modal@1.0.0 [kages/modal@1] Dialog layered over the artifact; opened and closed by commands, Escape or the close button.
  props: label*:string, open:boolean, closeLabel:string · slots: children · events: change · outputs: open · commands: open, close, toggle
  use: Place content in children. Open with a button command {do:'call',target:modal,command:'open'}; Escape, the backdrop and the close button emit change {open:false}. Use sparingly for confirmations and detail.
- switch → core/switch@1.0.0 [kages/switch@1] Labelled on/off toggle with a public checked state.
  props: label*:string, checked:boolean, disabled:boolean · events: change · outputs: checked
  use: Use for an immediate on/off setting; change emits {checked}. Use checkbox for form-style choices.
- combobox → core/combobox@1.0.0 [kages/combobox@1] Type-to-filter single choice with a keyboard listbox; the value is always one of the options.
  props: label*:string, options*:array, value:string, name:string, placeholder:string, empty:string, required:boolean, disabled:boolean · events: change · outputs: value
  use: Use when the option list is long enough to search. options [{value,label}]; change emits {value}. Free text is not accepted.
- tree → core/tree@1.0.0 [kages/tree@1] Expandable hierarchy with keyboard navigation and a selected node id.
  props: label*:string, nodes*:array, value:string, expandAll:boolean, empty:string · events: select · outputs: value
  use: nodes: [{id,label,children?}] up to depth 8 and 500 nodes. select emits {id}; arrows move, Right/Left expand and collapse.
- data-grid → core/data-grid@1.0.0 [kages/data-grid@1] Sortable, filterable, paged table whose rows can be selected.
  props: label*:string, columns*:array, rows*:array, pageSize:number, filterable:boolean, sortable:boolean, empty:string · events: select · outputs: selected
  use: columns [{key,label}], rows objects. Sorts, filters (filterable) and pages in place; select emits {row,index} and the selected row is the public output.
- kanban → core/kanban@1.0.0 [kages/kanban@1] Columns of cards that move between columns with buttons; the moved board is public.
  props: label*:string, columns*:array, cards*:array · events: move · outputs: board
  use: columns [{id,title}], cards [{id,title,column,description?}]. Buttons move a card; move emits {id,from,to,cards} and the new board is output `board` (null until moved).
- calendar → core/calendar@1.0.0 [kages/calendar@1] Month grid with event dots, month navigation and a selected ISO date.
  props: label*:string, month*:string, events:array, value:string, weekStart:0|1 · events: change · outputs: value
  use: month is YYYY-MM (required, so the render is deterministic). events [{date:YYYY-MM-DD,title}]. change emits {value}; weekStart 0 or 1.
- carousel → core/carousel@1.0.0 [kages/carousel@1] One slide at a time with previous/next, dots and arrow keys; the slide index is public.
  props: label*:string, slides*:array, index:number, empty:string · events: change · outputs: index
  use: slides [{title?,text?,src?,alt?}]; image src follows the image block's passive rules. change emits {index}.
- markdown → core/markdown@1.0.0 [kages/markdown@1] Markdown subset (headings, lists, quotes, code, emphasis, links, $math$) rendered as elements, never HTML.
  props: text*:string
  use: Subset only: #-### headings, lists, > quotes, ``` code, **bold**, *italic*, `code`, [links](https://…) and $tex$ / $block$ math. No raw HTML.
- math → core/math@1.0.0 [kages/math@1] TeX math (fractions, roots, scripts and limits, matrices, cases, accents, stretchy delimiters, Greek and symbols) rendered as accessible elements.
  props: tex*:string, display:boolean, label:string
  use: TeX math, not LaTeX documents: \frac \binom \sqrt[n]{} ^ _ \sum_{i}^{n} \int \lim, \left( \right), \begin{pmatrix|bmatrix|vmatrix|cases|aligned}…\end, \hat \vec \overline, \text{} \mathbb \mathcal \mathbf, Greek and common symbols. display:true stacks limits above and below. Unknown commands render as their name; no macros, no packages.
- deck → core/deck@1.0.0 [kages/deck@1] Slide deck: one slide at a time on a fixed-ratio stage with keyboard navigation, a slide rail and optional speaker notes; the slide index is public.
  props: label*:string, slides*:array, index:number, ratio:16:9|4:3, palette:inherit|ocean|mint|violet|amber|rose, notes:boolean, empty:string · events: change · outputs: index
  use: A presentation: a talk, pitch or walkthrough shown one slide at a time. slides [{layout?:title|section|content|split|quote|stat, eyebrow?, title?, text?, items?:string[<=8], quote?, cite?, value?, caption?, src?, alt?, notes?}], up to 60. Open with a title slide, give every slide one idea and at most 8 short items, and use split with src+alt when a picture carries the point. ratio 16:9 (default) or 4:3; palette tints the stage; notes:true shows each slide's notes under it. change emits {index}; the shown index is the public output `index`, so a progress label or a link can bind to it. Navigation clamps at both ends. Use carousel for an unordered gallery, guide for chaptered reading.
- slides → core/slides@1.0.0 [kages/slides@1] Whole presentation root. Requires document kind:slides; ordered children are slide frames with normal blocks.
  props: label*:string, index:number · slots: children · events: change · outputs: index
  use: A whole presentation, with kind:slides. Use root id slides (not root), ordered children of type slide. Notes appear only in presenter view. Use deck for legacy compact text-only embedded decks.
- slide → core/slide@1.0.0 [kages/slide@1] A fixed 16:9 frame holding ordinary blocks; only directly under a slides root.
  props: title*:string, layout:title|section|content|two-column|media|quote|big-number, palette:inherit|ocean|mint|violet|amber|rose, notes:string · slots: children, secondary
  use: One idea per slide. title/section may have no body. two-column requires both slots; all other layouts use children only. Dense content must be split, not shrunk. Notes are authored data, not private secrets.
- combo-chart → core/combo-chart@1.2.0 [kages/combo-chart@1] Grouped bars and lines on one shared axis for categories, with a legend and data table.
  props: label*:string, categories*:array, series*:array, xLabel:string, empty:string, colorDomain:array, takeaway:string, unit:string, source:string, updatedAt:string, status:ready|loading|error|stale, statusMessage:string, treatment:plain|inset|bordered
  use: categories: string[]; series: [{name,kind:'bar'|'line',values:number[]}] aligned to categories (null gaps allowed). Use to compare a volume (bars) with a rate or target (line). One axis only. Use colorDomain:[category labels or series names] in the same order across related charts; category colors remain stable when data order/rank changes. Section palettes do not recolor data. Add takeaway, unit, source and updatedAt for context. status ready|loading|error|stale makes data availability explicit. treatment:plain removes container chrome; inset creates a quiet surface; bordered separates independently usable panels. Use xTicks:integer for ordinal numeric periods on Cartesian plots. height controls Cartesian plot height from 180 to 480px. Range controls are disclosed on demand.
- stacked-bar-chart → core/stacked-bar-chart@1.2.0 [kages/stacked-bar-chart@1] Stacked columns of series per category, absolute or normalised to 100%.
  props: label*:string, percent:boolean, categories*:array, series*:array, xLabel:string, empty:string, colorDomain:array, takeaway:string, unit:string, source:string, updatedAt:string, status:ready|loading|error|stale, statusMessage:string, treatment:plain|inset|bordered
  use: categories + series [{name,values}]. percent:true normalises each column to 100%. Negative values are ignored; use combo-chart for signed data. Use colorDomain:[category labels or series names] in the same order across related charts; category colors remain stable when data order/rank changes. Section palettes do not recolor data. Add takeaway, unit, source and updatedAt for context. status ready|loading|error|stale makes data availability explicit. treatment:plain removes container chrome; inset creates a quiet surface; bordered separates independently usable panels. Use xTicks:integer for ordinal numeric periods on Cartesian plots. height controls Cartesian plot height from 180 to 480px. Range controls are disclosed on demand.
- funnel-chart → core/funnel-chart@1.2.0 [kages/funnel-chart@1] Ordered stages narrowing by value, with the share of the first stage; stages can be selected.
  props: interactive:boolean, selected:string, label*:string, stages*:array, empty:string, colorDomain:array, takeaway:string, unit:string, source:string, updatedAt:string, status:ready|loading|error|stale, statusMessage:string, treatment:plain|inset|bordered · events: select · outputs: selected
  use: stages: [{label,value}] in order, values non-increasing for a true funnel. interactive: select emits {label,value,index}; output `selected` is the label (selecting again clears). Use colorDomain:[category labels or series names] in the same order across related charts; category colors remain stable when data order/rank changes. Section palettes do not recolor data. Add takeaway, unit, source and updatedAt for context. status ready|loading|error|stale makes data availability explicit. treatment:plain removes container chrome; inset creates a quiet surface; bordered separates independently usable panels. Use xTicks:integer for ordinal numeric periods on Cartesian plots. height controls Cartesian plot height from 180 to 480px. Range controls are disclosed on demand.
- treemap → core/treemap@1.2.0 [kages/treemap@1] Rectangles sized by value, packed to near-square, with optional selection.
  props: interactive:boolean, selected:string, label*:string, items*:array, empty:string, colorDomain:array, takeaway:string, unit:string, source:string, updatedAt:string, status:ready|loading|error|stale, statusMessage:string, treatment:plain|inset|bordered · events: select · outputs: selected
  use: items: [{label,value}] with positive values (up to 80). Use for part-to-whole with many parts; interactive select emits {label,value,index}; output `selected` is the label. Use colorDomain:[category labels or series names] in the same order across related charts; category colors remain stable when data order/rank changes. Section palettes do not recolor data. Add takeaway, unit, source and updatedAt for context. status ready|loading|error|stale makes data availability explicit. treatment:plain removes container chrome; inset creates a quiet surface; bordered separates independently usable panels. Use xTicks:integer for ordinal numeric periods on Cartesian plots. height controls Cartesian plot height from 180 to 480px. Range controls are disclosed on demand.
- sankey → core/sankey@1.2.0 [kages/sankey@1] Flows between nodes in left-to-right layers, with widths proportional to value.
  props: label*:string, nodes*:array, links*:array, empty:string, colorDomain:array, takeaway:string, unit:string, source:string, updatedAt:string, status:ready|loading|error|stale, statusMessage:string, treatment:plain|inset|bordered
  use: nodes [{id,label?}], links [{from,to,value>0}]. Layers are computed left to right; links must point forward (cycles are dropped). Use for flows such as budget or conversion paths. Use colorDomain:[category labels or series names] in the same order across related charts; category colors remain stable when data order/rank changes. Section palettes do not recolor data. Add takeaway, unit, source and updatedAt for context. status ready|loading|error|stale makes data availability explicit. treatment:plain removes container chrome; inset creates a quiet surface; bordered separates independently usable panels. Use xTicks:integer for ordinal numeric periods on Cartesian plots. height controls Cartesian plot height from 180 to 480px. Range controls are disclosed on demand.
- map → core/map@1.1.0 [kages/map@1] Choropleth of GeoJSON Polygon/MultiPolygon regions shaded by value, with optional selection.
  props: interactive:boolean, selected:string, label*:string, features*:array, empty:string, colorDomain:array, takeaway:string, unit:string, source:string, updatedAt:string, status:ready|loading|error|stale, statusMessage:string · events: select · outputs: selected
  use: features: [{id,name?,value?,geometry}] where geometry is GeoJSON Polygon or MultiPolygon in [lon,lat]. Shades by value; interactive select emits {id,name,value}; output `selected` is the id. Bring simplified boundaries: 20,000 points total. Use colorDomain:[category labels or series names] in the same order across related charts; category colors remain stable when data order/rank changes. Section palettes do not recolor data. Add takeaway, unit, source and updatedAt for context. status ready|loading|error|stale makes data availability explicit.
- tab-panel → core/tab-panel@1.0.0 [kages/tab-panel@1] Tabs whose panels hold blocks: panel1..panel6 map to the tabs in order, and only the selected panel shows.
  props: label*:string, tabs*:array, value:string · slots: panel1, panel2, panel3, panel4, panel5, panel6 · events: change · outputs: value
  use: tabs: [{id,label}] (max 6); put each tab's blocks in slot panel1, panel2… in the same order. Empty value means the first tab. change emits {id}. Use for alternatives, not for sequence (use stepper).
- code-tabs → core/code-tabs@1.0.0 [kages/code-tabs@1] One code listing in several languages behind tabs, with a copy button; code is displayed, never run.
  props: caption:string, tabs*:array, value:string · events: change · outputs: value
  use: tabs: [{id,label,language?,code}]. Use for the same snippet in several languages or shells. Code is literal text; the copy button copies the visible tab.
- anchor → core/anchor@1.0.0 [kages/anchor@1] Invisible jump target; place it just before a heading so a table of contents can link to it.
  props: name*:string
  use: name becomes a jump target (letters, digits, - and _). Put one before each heading you want to link to.
- toc → core/toc@1.0.0 [kages/toc@1] On-this-page outline of links that scroll to anchors, highlighting the section in view.
  props: title:string, items*:array, sticky:boolean, value:string · events: select · outputs: value
  use: items: [{label,target,level?}] where target is an anchor name defined by an `anchor` block on the same page. sticky keeps it in view while scrolling. Every target needs a matching anchor.
- video → core/video@1.0.0 [kages/video@1] Video with native controls, optional poster, captions and transcript; never autoplays.
  props: label*:string, src*:string, poster:string, caption:string, transcript:string, captions:array
  use: src is an https URL or local path. Add captions [{src,lang,label}] and a transcript for accessibility. No autoplay. For a YouTube video use the youtube block.
- youtube → core/youtube@1.0.0 [kages/youtube@1] YouTube video as a thumbnail; plays over the page, or on YouTube.
  props: video*:string, title*:string, caption:string, start:number, shape:auto|landscape|portrait
  use: video: a YouTube or Shorts link, or an 11-char id. title labels the play button. start: seconds. Shorts are portrait. Use for anything on YouTube.
- audio → core/audio@1.0.0 [kages/audio@1] Audio with native controls, optional captions and transcript; never autoplays.
  props: label*:string, src*:string, caption:string, transcript:string, captions:array
  use: src is an https URL or local path. Add a transcript for accessibility. No autoplay.
- glossary → core/glossary@1.0.0 [kages/glossary@1] Terms and their meanings as a description list.
  props: title:string, items*:array
  use: items: [{term,definition}] in the order to read them; one sentence per definition. Put it near the end of a long page. Define a term where it is first used too.
- references → core/references@1.0.0 [kages/references@1] Numbered sources a page cites; rich-text cite runs link to them by id.
  props: title:string, items*:array
  use: items: [{id,label,href?,detail?}] in citation order; the list is numbered 1, 2, 3… in that order. In prose, cite with a rich-text run {text:"1",cite:"<id>"} whose text is the item's position. href is https; detail is the publisher or author. Every cited id must exist here, and every claim from a source should cite it.
- gallery → core/gallery@1.0.0 [kages/gallery@1] Grid of thumbnails opening a keyboard-operable lightbox; the open image index is public (-1 = closed).
  props: label*:string, items*:array, index:number, empty:string · events: change · outputs: index
  use: items: [{src,alt,caption?}] with the image block's source rules. Thumbnails open a lightbox; arrows navigate, Escape closes. index -1 means closed.
- date-range → core/date-range@1.0.0 [kages/date-range@1] Start and end dates with native pickers; flags an end before the start. Value is {start,end} (ISO dates).
  props: label*:string, value:object, name:string, min:string, max:string, required:boolean, disabled:boolean, error:string · events: change · outputs: value
  use: Use for periods and bookings. value is {start,end}; change emits {start,end}. An end before the start shows an inline message. min/max bound both dates.
- file-upload → core/file-upload@1.0.0 [kages/file-upload@1] Pick files read locally in the browser: reports name, size, type and the text of small text files; nothing is uploaded.
  props: label*:string, accept:string, multiple:boolean, maxBytes:number, readAs:text|none, name:string, help:string, required:boolean, disabled:boolean, error:string, files:array · events: change · outputs: files
  use: Local read only. accept like '.csv,text/plain'; maxBytes up to 1,000,000 (default 100,000); multiple allows up to 5. change emits {files:[{name,size,type,text|null,error}]}. Bind the output into state to preview or parse it with blocks; there is no upload.
- guide → core/guide@1.1.0 [kages/guide@1] Editorial field guide with chapter navigation, responsive menu, reading canvas and previous/next links. Compose each chapter from ordinary blocks.
  props: title*:string, description:string, mark:string, eyebrow:string, note:string, label:string, themeToggle:boolean, palette:inherit|ocean|mint|violet|amber|rose, chapters*:array, value:string · slots: children, actions, footer · events: change · outputs: value
  use: Use as root for a field guide/handbook. chapters [{id,label}] has at most 40 unique lowercase slug ids. Initialize state.chapter to the first id, bind value to it and set chapter from change {id}. Put chapter sections in children with visible:$eq(state.chapter,id). Native host chapter links/history work in full preview and shared views; embedded copies keep local navigation. Add actions and footer slots. The rail follows scrolling in fill frames, collapses to a Chapters button in narrow containers, and preserves in-chapter state. Use heading level 1 for each chapter opening. One guide per artifact.
- disclosure → core/disclosure@1.0.0 [kages/disclosure@1] Expandable evidence or troubleshooting entry containing real blocks, including citations, code and actions.
  props: title*:string, eyebrow:string, badge:string, palette:inherit|ocean|mint|violet|amber|rose, open:boolean · slots: children · events: change · outputs: open
  use: Put rich detail in children: paragraphs, citations, code, links. title is the summary; eyebrow is category, badge is evidence status. Repeat a disclosure over a filtered dataset for searchable caveats or sources, with a stable repeat key. open is public; change emits {open}. Default behavior toggles without wiring. Native details gives keyboard access. Do not hide the only explanation of a critical risk.
- canvas → core/canvas@1.1.0 [kages/canvas@1] A complete artifact with a coherent presentation personality and optional explicit theme.
  props: title:string, eyebrow:string, description:string, personality:editorial|analytical|exploratory|teaching|showcase, density:comfortable|compact, appearance:inherit|light|dark · slots: children, actions, footer, lead, support
  use: Root for polished reports and tools. Choose analytical for compact metrics/charts, editorial for reading, exploratory for controls, teaching for progressive lessons, showcase for spacious stories. appearance:dark recreates a restrained dark analytical report; inherit follows the reader. Put metric grids and charts directly in children. Use one personality per artifact and inherit section palettes. Always label illustrative data. Put the primary chart or figure in lead. actions and support form a supporting pane on wide screens and a toggled controls region on phones, after the primary visual. children is supporting content. Editorial/showcase keep an open reading composition; analytical/exploratory/teaching use a two-pane work area. Avoid repeating a block in two slots.
- histogram-chart → core/histogram-chart@1.1.0 [kages/histogram-chart@1] Frequency distribution with equal-width bins, selectable ranges and exact counts.
  props: label*:string, values*:array, bins:number, selected:string, empty:string, colorDomain:array, takeaway:string, unit:string, source:string, updatedAt:string, status:ready|loading|error|stale, statusMessage:string, treatment:plain|inset|bordered · events: select · outputs: selected
  use: Frequency distribution with equal-width bins, selectable ranges and exact counts. Supply a takeaway, unit and source; label sample data illustrative. Histogram: values and bins (2–30); select emits bin id/min/max/count. Box: ordered min/q1/median/q3/max, never inferred confidence. Waterfall: items {label,value,total?}; total sets the running value. Small multiples: panels [{label,items:[{x,y,id?,label?}]}], shared domains and optional point selection. treatment:plain removes container chrome; inset creates a quiet surface; bordered separates independently usable panels. Use xTicks:integer for ordinal numeric periods on Cartesian plots. height controls Cartesian plot height from 180 to 480px. Range controls are disclosed on demand.
- box-plot → core/box-plot@1.1.0 [kages/box-plot@1] Compare supplied five-number summaries on a shared horizontal scale.
  props: label*:string, items*:array, min:number, max:number, empty:string, colorDomain:array, takeaway:string, unit:string, source:string, updatedAt:string, status:ready|loading|error|stale, statusMessage:string, treatment:plain|inset|bordered
  use: Compare supplied five-number summaries on a shared horizontal scale. Supply a takeaway, unit and source; label sample data illustrative. Histogram: values and bins (2–30); select emits bin id/min/max/count. Box: ordered min/q1/median/q3/max, never inferred confidence. Waterfall: items {label,value,total?}; total sets the running value. Small multiples: panels [{label,items:[{x,y,id?,label?}]}], shared domains and optional point selection. treatment:plain removes container chrome; inset creates a quiet surface; bordered separates independently usable panels. Use xTicks:integer for ordinal numeric periods on Cartesian plots. height controls Cartesian plot height from 180 to 480px. Range controls are disclosed on demand.
- waterfall-chart → core/waterfall-chart@1.1.0 [kages/waterfall-chart@1] Explain positive/negative contributions and explicit totals in sequence.
  props: label*:string, items*:array, format:number|currency|percent, empty:string, colorDomain:array, takeaway:string, unit:string, source:string, updatedAt:string, status:ready|loading|error|stale, statusMessage:string, treatment:plain|inset|bordered
  use: Explain positive/negative contributions and explicit totals in sequence. Supply a takeaway, unit and source; label sample data illustrative. Histogram: values and bins (2–30); select emits bin id/min/max/count. Box: ordered min/q1/median/q3/max, never inferred confidence. Waterfall: items {label,value,total?}; total sets the running value. Small multiples: panels [{label,items:[{x,y,id?,label?}]}], shared domains and optional point selection. treatment:plain removes container chrome; inset creates a quiet surface; bordered separates independently usable panels. Use xTicks:integer for ordinal numeric periods on Cartesian plots. height controls Cartesian plot height from 180 to 480px. Range controls are disclosed on demand.
- small-multiples → core/small-multiples@1.1.0 [kages/small-multiples@1] Compare up to twelve line or scatter panels using the same X/Y domains.
  props: label*:string, panels*:array, kind:line|scatter, interactive:boolean, selected:object, xLabel:string, yLabel:string, empty:string, colorDomain:array, takeaway:string, unit:string, source:string, updatedAt:string, status:ready|loading|error|stale, statusMessage:string, treatment:plain|inset|bordered · events: select · outputs: selected
  use: Compare up to twelve line or scatter panels using the same X/Y domains. Supply a takeaway, unit and source; label sample data illustrative. Histogram: values and bins (2–30); select emits bin id/min/max/count. Box: ordered min/q1/median/q3/max, never inferred confidence. Waterfall: items {label,value,total?}; total sets the running value. Small multiples: panels [{label,items:[{x,y,id?,label?}]}], shared domains and optional point selection. treatment:plain removes container chrome; inset creates a quiet surface; bordered separates independently usable panels. Use xTicks:integer for ordinal numeric periods on Cartesian plots. height controls Cartesian plot height from 180 to 480px. Range controls are disclosed on demand.
- csv-import → core/csv-import@1.0.0 [kages/csv-import@1] Preview local CSV, choose safe column types, then explicitly import rows into artifact state.
  props: label*:string, text:string, rows:array, columns:array, types:object · events: import · outputs: rows, columns, types
  use: Local CSV intake with quoted fields, type preview and explicit Import data. Bounds: 1 MB, 50 columns, 5,000 rows. Leading-zero identifiers remain strings. Public rows/columns/types update only after import; wire import to state for charts and tables. Does not upload, persist or share data by itself; make configured storage scope visible before saving.
- source-status → core/source-status@1.0.0 [kages/source-status@1] Show actual data provenance, refresh outcomes and requested persistence scope.
  props: label*:string, source:string, status:idle|ready|sample|imported|stale|error, loading:boolean, message:string, updatedAt:string, refreshable:boolean, scope:session|personal|shared · events: refresh
  use: Bind status/message/updatedAt to the object written by a fetch action's statusInto. Bind loading to pendingInto. Wire refresh to fetch; refreshable is false unless configured. statusInto distinguishes ready, sample, stale and error. retainOnError:true keeps an existing snapshot when refresh fails. Only a real successful load advances updatedAt. scope describes requested storage, not proof that a host saved anything; the default published viewer is session-only.
- boundary-diagram → core/boundary-diagram@1.2.0 [kages/boundary-diagram@1] Authored system boundaries with nested cards, selectable text and routed child endpoints.
  props: label*:string, width*:number, height*:number, zones:array, cards*:array, edges:array, caption:string
  use: The default figure for architecture, flows, guard flows, lifecycles, sequences, navigation maps and ERDs: zones for real boundaries, titled cards with mono lines, orthogonal labelled edges, a takeaway caption. For a selectable detail, bind a choice beside it. Static only. width/height are canvas units (100..20000). zones/cards: {id,x,y,width,height,label?,title?,subtitle?,lines?:[{text,y,x?,font?:mono|sans,emphasis?:normal|accent}],rules?:[y],children?:[same rectangle],style?:solid|dashed|dotted,outline?:muted|strong,palette?:inherit|ocean|mint|violet|amber|rose}. Children use parent-relative coordinates; globally unique IDs, at most four child levels and 2000 rectangles total. At least one zone or card is required. Sibling and non-nested cards/cells must not overlap; zones are exempt. Keep text clear of later child rectangles. Card title baseline 33, subtitle 59, inset 20; cell inset 14. zones default to dashed outlines and uppercase mono labels; style overrides the outline. Unknown nested keys and zero-length route segments are errors. Use per-line emphasis:accent only where meaningful. edges: {from,to,fromSide,toSide,fromPort?,toPort?,via?:[[x,y]],style?,palette?,arrows?:none|end|both,label?,labelX?,labelY?}. Sides left/right/top/bottom, ports 0..1 along the side (default .5); via and label positions are canvas coordinates. Route orthogonally through gutters. Every endpoint must exist, including children. Text is literal, never HTML/SVG markup. Match line baselines and card dimensions to the content; no truncation. Phone uses contained keyboard-accessible horizontal scroll at original text size. Example: reference/examples/system-boundary-example.kage.json in the full example library. The technical palette applies only without a workspace design; pinned workspace colours take precedence. On wider screens the drawing centres in its column and scales down to fit, to no less than 72%; size the canvas to the page (about 1100-1300 units on a wide page, 700 on a reading page) so it reads at full size. labelX/labelY place the start and baseline of an edge label, not its centre; keep labels out of gaps narrower than their text. caption states the figure's claim. 1.2.0 draws in the page's own colours with rounded cards and fine strokes; titles are about 10 canvas units per character and mono lines about 8.5. header:true shades a card's title row (put the first line at y 74 or below); a line with align:end sits against the card's right inner edge, for a type or value column.
- html → core/html@1.0.0 [kages/html@1] Author markup for pasted rich text, with no script, style sheet, form, SVG or embed: an allowlisted subset of HTML rendered as plain elements.
  props: markup*:string, label:string
  use: Escape hatch for pasted rich text or vendor-formatted snippets when no block fits; prefer text, markdown, table, list and image. markup is a literal string (no expressions, bind or composition inputs) up to 100,000 characters. No scripts, style sheets, forms, SVG, iframes or embeds; links are https, mailto:, #fragment or /local. class takes only cols-2, cols-3, row, stack, center, muted, lead, small, note; inline style takes listed properties with bounded values; use var(--kg-*) colours so dark mode works. https images are fetched by the reader's browser: the image host learns the reader viewed the page, when, and their IP, so never use tracking URLs; html images need a CORS-enabled host, otherwise use the image block. Hostile content fails validation; h1 becomes h2 and unknown tags are unwrapped with a warning. · avoid: Layouts, charts, controls or anything a block already does; markup computed from state.
- diff → core/diff@1.0.0 [kages/diff@1] Annotated diff with file headers, hunks, line numbers and severity-tagged margin notes.
  props: label*:string, files*:array, language:string, caption:string, empty:string
  use: files: [{path, oldPath?, status?: modified|added|deleted|renamed, hunks: [{header?, lines: [{kind: context|add|del|meta, text, old?, new?}], annotations?: [{line, text, severity?: info|warning|danger}]}]}] where line is the 1-based line index inside its hunk. Up to 50 files and 5000 lines; text stays literal. Use for PR walkthroughs; put the biggest finding first.
- copy → core/copy@1.0.0 [kages/copy@1] Button that copies bound text to the clipboard, with the exact text visible as a selectable fallback.
  props: label*:string, text*:string
  use: label is the button verb (e.g. 'Copy as prompt'); bind `text` from state or data with $tpl when the result changes. The full text stays visible in a focusable pre block if the clipboard is refused. Keep prompt text under 20,000 characters.
- motion-preview → core/motion-preview@1.0.0 [kages/motion-preview@1] Live cubic-bezier motion preview that replays as its four curve values change, with reduced-motion respect.
  props: label*:string, caption:string, x1:number, y1:number, x2:number, y2:number, duration:number
  use: Bind x1, y1, x2, y2 to state from sliders; x stays in 0..1, y in -1..2, duration 100..5000ms. Changes replay automatically and Replay restarts it. Prefers-reduced-motion shows the resting state. Pair with a code block showing the exact cubic-bezier() value.
