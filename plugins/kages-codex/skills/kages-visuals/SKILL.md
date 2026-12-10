---
name: kages-visuals
description: Pick and draw the right figure in a Kage (boundary diagram by default; scene, chart, timeline, stepper) with real labels, layout and the right level of interactivity. Use before adding any diagram, chart or illustration.
---

# Kages visuals

A diagram earns its place when its *shape* answers the reader's question:
where a request goes, what owns what, which state comes next. If a sentence or
a table says it faster, write that instead. The method below is Archify's
(github.com/tt-a1i/archify) and the C4 model's applied to Kage blocks. Its
rules are restated here as rules; nothing on this page asks you to copy an
existing Kage.

**The default figure is a `boundary-diagram`.** You place every zone, card and
edge, so the picture follows the reader's question instead of a layout
engine's: named zones for real boundaries, cards with a title and mono detail
lines, orthogonal edges with short labels, a caption that states the claim.
The auto-layout `diagram` block is not a default for any job; it is kept for
one case, a large graph the reader explores (see the table). Read
`kages-visuals/reference/diagramming.md` for the block mechanics once you have chosen the job here.

## 1. Choose the figure from the question

Write the reader's question in one line first, for example "why does opening
one Kage load the whole workspace?". The question picks the job; the job picks
the block and its recipe.

| The question | Job | Block and recipe |
| --- | --- | --- |
| What is it made of, and what talks to what? | architecture | `boundary-diagram`: zones for deployment or trust boundaries, one card per component with a mono technology line, edges labelled with the call or protocol |
| What happens, in which order, with which gates? | flow, pipeline | `boundary-diagram`: the happy path as one row left to right, each gate a card with its condition, the rejected or retry branch directly below its gate |
| Who may do this, and what stops them? | approval or guard flow | `boundary-diagram`: guards in order on one row, each with a mono condition line; each deny edge drops to an outcome card below, labelled `denied`, `429` |
| Who calls whom, and what comes back? | sequence | `boundary-diagram` with one lane per party and numbered messages (`1 · request`); a numbered `table` (step, from, to, message) for more than four parties |
| Where does the data or money go? | data flow | `boundary-diagram`, every edge labelled by its payload, each store inside the zone that owns it |
| Which state is it in, and what moves it on? | lifecycle | `boundary-diagram`: main path on one row, terminal states with their own palette, a real edge back through the corridor for each retry |
| Which tables, columns and keys? | ERD | `boundary-diagram`, one `header:true` card per table (recipe in `kages-visuals/reference/diagramming.md`) |
| Where can the reader go from here? | navigation map | `boundary-diagram`: one zone per area (tabs, flow, menu), a fan-out spine from a menu card, long jumps in a corridor above the zones |
| What contains what? | tree | `tree` for a deep outline; nested `boundary-diagram` zones for two or three levels |
| When did things happen? | timeline | `timeline` |
| Where did the time go? | waterfall | `bar-chart` of durations; never rectangles in a `scene` |
| A geometric figure (floor plan, annotated part) | scene | `scene`, token colours only |
| Nine or more nodes the reader will search, zoom, collapse and select | explore | `diagram` with `explore:true` and the selection driving another block (`kages-visuals/reference/interaction-levels.md`); the only job where the auto layout earns its place |

Never draw a list of fields as boxes or fake a chart with shapes: `table` and
the chart blocks carry an accessible data table for free. Three steps without
branches are a numbered `list`, not a figure.

A small figure whose selection should change a detail panel stays a static
`boundary-diagram`. Put the selection in a labelled `choice` or `tabs` control
bound to the same state beside it; the control is clearer on a phone than a
tap target inside a scrolling figure.

**Outside a Kage, Archify is better** for a README or repository image
(static SVG export), code analysis, an animated walk-through or a long
sequence trace. A Kage never embeds its HTML; use it to sketch geometry, then
author the figure as a `boundary-diagram`.

## 2. Trace every node to evidence

For a diagram of a real system, the source is the authority. Before drawing:

- Name each node after a thing you can point at: a table, a route, a function,
  a queue. Keep `file:line` for each one and cite them beside the figure (in the
  caption, the prose or a `code` block).
- Derive each arrow from a call site, a query or a config entry: who initiates,
  who receives, what crosses. A responsibility ("maintains tasks") does not
  prove a read or a write.
- Keep the conditions that change the answer (only for the owner, on a cache
  miss) on the arrow or card they apply to.
- Do not invent topology to balance a picture, and say what you left out in the
  caption. Illustrative numbers are labelled illustrative; missing personal
  facts are asked for, not made up.

## 3. Compose: one direction, branches beside their owner

- **The main path reads left to right.** Put the reader's main journey on one
  row in reading order; neighbours on the path sit next to each other. Use top
  to bottom for a hierarchy or a layered stack, or for a short path (three or
  four cards) whose row would not fit a `reading` column at full size; never
  because a stack was easier to author.
- **Branches and stores sit beside the card that owns them**, directly above or
  below it, so the edge is one straight line. Keep all branches of one row on
  the same side.
- **Returns run through an empty corridor** above or below the figure, on the
  side with no branches, instead of crossing them.
- **Crossings first, then bends.** Crossed edges are the strongest drag on
  reading a graph; move a card before adding a bend, and never route an edge
  through a card.
- **Comparisons share one frame.** Before and after go in one figure as two
  rows on the same grid, or as two figures of the same size and direction, so
  the reader can point at the step that changed.
- **Zones mean something real.** Draw a zone only for an actual boundary
  (a process, a machine, a network, a trust or persistence boundary), a lane
  (one party in a sequence, today against target) or an area of an app. Name
  it. Members sit in one compact cluster and non-members stay outside it.
  Whitespace groups everything else.
- **Split rather than shrink.** Over about 12 cards, or when the main path
  doubles back, use one overview plus one figure per area.

## 4. Draw it: canvas, cards, edges

- **Canvas for the column.** About 1100-1300 units on a `wide` page, about 700
  on a `reading` page, 500-600 in half of a `split`. Width and height follow the
  content; leave a 20-40 unit margin and a 40-60 unit corridor wherever a
  return or a long jump runs.
- **Grid first.** One card width per column, one gap between rows, cards of a
  column under one another so their edges run straight. Typical cards are 56
  units tall with a title only, 84 with one mono line.
- **Cards: name, then detail.** The `title` names the thing; one or two mono
  `lines` carry the technology, command, column or condition. Sentences belong
  in the caption. No icons, no decorative cards.
- **Orthogonal edges.** Pick `fromSide`/`toSide` so the edge leaves toward its
  target, set ports at the card's centre (or spread several at even fractions),
  and add `via` elbows in the gutters between cards. A fan-out from one card
  runs down a shared spine (`via` at one x) into each target's side.
- **Edge labels beside their own edge**: about three words naming the action or
  payload, placed with `labelX`/`labelY` beside a vertical segment or above a
  horizontal one, never in a gap narrower than the text.
- **Dashed for optional or asynchronous** paths; otherwise one plain solid
  stroke. Arrowheads come with the edge.
- **Phone.** The figure scrolls inside itself at its authored size, so text
  stays readable; the caption outside the scroller carries the claim. Check both
  ends of the scroll region.

## 5. Labels fit or they move

Labels are data. Never let the renderer cut one; shorten the wording, move the
detail to a card line or the caption, or give the label more room.

| Block | Text | Limit |
| --- | --- | --- |
| `boundary-diagram` 1.2 | card title | about 10 canvas units a character: `width ≥ 40 + 10 × characters` |
| `boundary-diagram` 1.2 | mono line | about 8.5 units a character: `(width − 40) / 8.5` characters |
| `boundary-diagram` 1.2 | edge label | clear gap between the two cards `≥ 8.5 × characters + 20` units |
| `diagram` 1.6 (explore only) | node `label` / edge `label` | 22 / 20 characters a line, two lines; longer is cut |

- **Edge labels name the action or payload** ("writes record", "one row,
  18 KB"), in three words or so. Leave an edge unlabelled only when both ends
  already say it.
- **Card titles name the thing, not the sentence.** "kage_versions", not
  "Each version row stores the full signed document". The sentence goes in the
  caption.

## 6. One accent, one caption

- **One accent colour for the point.** Leave most cards and every plain edge
  without a palette, and give a palette to the one thing the figure is about:
  the step that got slower, the column that grows, the gate that fails. A
  second palette needs a second meaning and a key that names both. Colour is
  never the only cue: the title or a mono line says it too.
- **Use the same palette for the same meaning** across every figure and section
  on the page.
- **The caption states the takeaway**, not the title: "Every signed-in read
  loads the whole workspace to answer for one Kage", not "Read path". `label`
  is the accessible name; the caption is what the reader should conclude.

## Steppers are controls, not pictures

`stepper` is an interactive current-step control: one step is current and
every other step renders muted, and it is clickable only with
`interactive:true`. Use it only when the reader moves through steps and
something else on the page changes with the current step. Never use it to show
a static plan, an order of work or a pipeline; that is a numbered `table`, a
`list`, a `timeline` or a left-to-right `boundary-diagram`.

When a page does walk through a flow, put the stepper beside a static
`boundary-diagram` and drive a per-step detail block from the stepper's state
key (`visible` on `$eq`). A stepper that changes nothing has no reason to
exist.

## Importing Mermaid

Do not hand-copy a fenced Mermaid flowchart: run `kages from-mermaid <file>`
(operation `mermaid_to_diagram`). It compiles `graph`/`flowchart TD|LR` into
one static `diagram` block, lists every drop as a note, and rejects whole
anything it cannot preserve; a rejection means keep the original as a `code`
block and say why. Treat the result as the checked node and edge list: redraw
it as a `boundary-diagram` (subgraphs become zones) with the same nodes and
labelled edges, then apply steps 3 to 6. Keep the compiled `diagram` only for
the explore job.

## `boundary-diagram` contract in brief

Set canvas `width`/`height`, `zones` and `cards` with globally unique `id`,
`x`, `y`, `width`, `height`. Children use parent-relative coordinates; card
text uses literal `title`, `subtitle`, `lines:[{text,y,font:"mono"|"sans",x?,emphasis?:"accent",align?:"end"}]`
and `rules:[y]`. Zone `label` is monospace. Edges name a card or child through
`from`/`to`, plus `fromSide`/`toSide` (`left`, `right`, `top`, `bottom`).
Ports are fractions along a side, default .5. Use canvas-coordinate
`via:[[x,y]]` for orthogonal elbows and `labelX`/`labelY` for literal edge
labels. Choose `style:solid|dashed|dotted` and `arrows:none|end|both`. Colour
comes from `palette` and the system's tokens only. Unknown nested keys, orphan
label positions, zero-length route segments and overlapping sibling cards fail
validation. Worked figures in the kages skill's example library:
`architecture-explainer` (architecture), `figure-patterns` (guard flow and
ERD) and `system-boundary-example` (deployment zones).

## Rules for `scene`

- Token colours only; that is what survives dark mode and workspace designs.
- Every meaningful shape gets a `label`; decorative ones do not.
- Text must still read at 390px. If it only reads at 1200px it fails on a phone.
- If the content is nodes and edges, use `boundary-diagram`.

## Diagram review

Render before you hand off: `kages screenshot <file> --width 390,1200` (add
`--dark`), open the images, and answer each question from the image alone.

1. **The question.** Can a cold reader answer the one-line question from the
   figure? Follow the arrows from the start: who initiates, what crosses, what
   comes back.
2. **Evidence.** Does every card and arrow match a cited source? Is anything
   drawn that the source does not show?
3. **Direction.** Does the main path read left to right in one pass, with
   branches beside their owner and returns in a corridor?
4. **Lines.** No edge crosses a card, or another edge where moving a card would
   avoid it; no slanted segment from an off-centre port.
5. **Labels.** Is every label whole: no card text leaving its card, no edge
   label off its edge or over a line, no text the screenshot reports as too
   small at 390px?
6. **Zones.** Does every zone name a real boundary, lane or area, with every
   member inside it and every non-member outside?
7. **Accent.** Is the palette on the point alone, with the same meaning across
   the page?
8. **Caption.** Does the caption state the takeaway, and name what was left
   out?
9. **Controls.** Is every `stepper` interactive and wired to something that
   changes? Is every `explore` graph's selection read by another block?

Repair and re-render at most twice. If the second round still fails, simplify:
fewer cards, shorter labels, a split. "Findings-clean" means the checks passed;
"looks right" requires having looked.


## References in this skill

Open only the one the task needs.

- [reference/diagramming.md](reference/diagramming.md): drawing a diagram well: what to draw, labelled arrows, a shared grid, sizing, captions and centring
- [reference/interaction-levels.md](reference/interaction-levels.md): static, interactive or explore, and how block version pins work
