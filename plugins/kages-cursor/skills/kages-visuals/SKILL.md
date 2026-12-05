---
name: kages-visuals
description: Pick and draw the right figure in a Kage (diagram, boundary diagram, scene, chart, timeline, stepper) with real labels, layout and the right level of interactivity. Use before adding any diagram, chart or illustration.
---

# Kages visuals

A diagram earns its place when its *shape* answers the reader's question:
where a request goes, what owns what, which state comes next. If a sentence or
a table says it faster, write that instead. The method below is Archify's
(github.com/tt-a1i/archify) applied to Kage blocks. Its rules are restated
here as rules; nothing on this page asks you to copy an existing Kage.

Read `kages-visuals/reference/diagramming.md` for block mechanics (canvas sizing, grids, port
fractions, label placement) once you have chosen the block here.

## 1. Choose the diagram type from the question

Write the reader's question in one line first, for example "why does opening
one Kage load the whole workspace?". The question picks the type; the type
picks the block.

| The question | Type | Kage block |
| --- | --- | --- |
| What is it made of, and what talks to what? | architecture | `boundary-diagram` when deployment or trust boundaries carry the point; `diagram` for up to about 12 components without boundaries |
| What happens, in which order, with which gates? | workflow | `diagram`, happy path as one chain, branches hanging off it |
| Who calls whom, and what comes back? | sequence | `boundary-diagram` with one lane per party, or a numbered `table` (step, from, to, message) for more than four parties |
| Where does the data or money go? | data flow | `diagram` with every edge labelled by its payload; `boundary-diagram` when the stores sit inside different zones |
| Which state is it in, and what moves it on? | lifecycle | `diagram`, main path first, terminal states with their own palette, a real edge back for each retry |
| Which tables, columns and keys? | ERD | `boundary-diagram` with one `header:true` card per table (recipe in `kages-visuals/reference/diagramming.md`) |
| What contains what? | tree | `diagram` with `layout:"tree"` |
| When did things happen? | timeline | `timeline` |
| Where did the time go? | waterfall | `bar-chart` of durations; never rectangles in a `scene` |
| A geometric figure (floor plan, annotated part) | scene | `scene`, token colours only |

Never draw a list of fields as boxes or fake a chart with shapes: `table` and
the chart blocks carry an accessible data table for free.

## 2. Trace every node to evidence

For a diagram of a real system, the source is the authority. Before drawing:

- Name each node after a thing you can point at: a table, a route, a function,
  a queue. Keep `file:line` for each one and cite them beside the figure (in the
  caption, the prose or a `code` block).
- Derive each arrow from a call site, a query or a config entry: who initiates,
  who receives, what crosses. A responsibility ("maintains tasks") does not
  prove a read or a write.
- Keep the conditions that change the answer (only for the owner, on a cache
  miss) on the arrow or node they apply to.
- Do not invent topology to balance a picture, and say what you left out in the
  caption. Illustrative numbers are labelled illustrative; missing personal
  facts are asked for, not made up.

## 3. Compose: one direction, branches beside their owner

- **The main path reads left to right.** Put the reader's main journey on one
  row in reading order; neighbours on the path sit next to each other. Use top
  to bottom only for a hierarchy or layered stack, never because a stack was
  easier to author. In `diagram`, do not set `layout:"vertical"` for a flow; let
  `auto` go across, and if it cannot fit (see the limits below) split the flow
  or draw it as a `boundary-diagram`.
- **Branches and stores sit beside the node that owns them**, directly above or
  below it, so the edge is one straight line. Keep all branches of one row on
  the same side.
- **Returns run through an empty corridor** on the side of the path with no
  branches, instead of crossing them.
- **Comparisons share one frame.** Before and after go in one figure as two
  rows on the same grid, or as two figures of the same size and direction, so
  the reader can point at the step that changed.
- **Zones mean something real.** Draw a zone only for an actual boundary
  (a process, a machine, a network, a trust or persistence boundary) or for a
  lane (one party in a sequence, or today against target). Name it.
  Members sit in one compact cluster and non-members stay outside it. In
  `diagram`, `group` is a small label on the card, not a drawn boundary; use
  `boundary-diagram` zones when the boundary is the point.
- **Split rather than shrink.** Over about 12 nodes, or when the main path
  doubles back, use one overview plus one figure per area.

## 4. Labels fit or they move

Labels are data. Never let the renderer cut one; shorten the wording, move the
detail to a card line or the caption, or give the label more room.

| Block | Text | Limit |
| --- | --- | --- |
| `diagram` 1.6 | node `label` | 22 characters a line, two lines; longer is cut |
| `diagram` 1.6 | node `detail` | one mono line, about 34 characters |
| `diagram` 1.6 | edge `label` | 20 characters a line, two lines; drawn only where a clear spot exists, otherwise it is left to the connection table |
| `boundary-diagram` 1.2 | card title | about 10 canvas units a character: `width ≥ 40 + 10 × characters` |
| `boundary-diagram` 1.2 | mono line | about 8.5 units a character: `(width − 40) / 8.5` characters |
| `boundary-diagram` 1.2 | edge label | clear gap between the two cards `≥ 8.5 × characters + 20` units |

- **Edge labels name the action or payload** ("writes record", "one row,
  18 KB"), in three words or so. Leave an edge unlabelled only when both ends
  already say it.
- **Node labels name the thing, not the sentence.** "kage_versions", not
  "Each version row stores the full signed document". The sentence goes in the
  caption.

**Direction limits of `diagram` 1.6.** A flow goes left to right only when every
rank fits its container: about 260px per rank (330px with a `detail` line).
A `wide` page column holds four ranks; half of a `split`, a `reading` page or
any container under 500px holds two, and anything narrower stacks. A flow of
five or more steps that must read across goes in a `boundary-diagram`, which
you size yourself.

## 5. One accent, one caption

- **One accent colour for the point.** Leave most cards and every plain edge
  without a palette, and give a palette to the one thing the figure is about:
  the step that got slower, the column that grows, the gate that fails. A
  second palette needs a second meaning and a key that names both.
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
`list`, a `timeline` or a left-to-right `diagram`.

When a page does walk through a flow, wire the stepper and the diagram both
ways through one state key: the stepper's `value` and the diagram's `selected`
bind to the same state, and each one's event sets it. Drive a per-step detail
block from the same key (`visible` on `$eq`). A stepper that changes text while
the picture sits still has no reason to exist.

## Importing Mermaid

Do not hand-copy a fenced Mermaid flowchart: run `kages from-mermaid <file>`
(operation `mermaid_to_diagram`). It compiles `graph`/`flowchart TD|LR`
(labelled edges, chains, `&` fans, `subgraph` → `group`) into one static
`diagram` block, lists every drop as a note, and rejects whole anything it
cannot preserve. A rejection means keep the original as a `code` block and say
why. After an import, apply steps 3 to 5: direction, one accent, a takeaway
caption.

## Authored boundaries: `boundary-diagram`

Choose this static form when placement carries meaning: deployment zones, cards
with code and prose, table cards with columns, lanes, and connections to a
particular child.

Set canvas `width`/`height`, `zones` and `cards` with globally unique `id`,
`x`, `y`, `width`, `height`. Children use parent-relative coordinates; card
text uses literal `title`, `subtitle`, `lines:[{text,y,font:"mono"|"sans",x?,emphasis?:"accent",align?:"end"}]`
and `rules:[y]`. Zone `label` is monospace; write uppercase words explicitly.
Edges name a card or child through `from`/`to`, plus `fromSide`/`toSide`
(`left`, `right`, `top`, `bottom`). Ports are fractions along a side, default
.5. Use canvas-coordinate `via:[[x,y]]` for orthogonal elbows and
`labelX`/`labelY` for literal edge labels. Choose `style:solid|dashed|dotted`
(dashed for optional or asynchronous) and `arrows:none|end|both`. Colour comes
from `palette` and the system's tokens only. Unknown nested keys, orphan label
positions, zero-length route segments and overlapping sibling cards fail
validation. On a phone the figure scrolls inside itself at its authored size,
so check both ends of the scroll region.

## Rules for `scene`

- Token colours only; that is what survives dark mode and workspace designs.
- Every meaningful shape gets a `label`; decorative ones do not.
- Text must still read at 390px. If it only reads at 1200px it fails on a phone.
- If the content is nodes and edges, use `diagram` or `boundary-diagram`.

## Diagram review

Render before you hand off: `kages screenshot <file> --width 390,1200` (add
`--dark`), open the images, and answer each question from the image alone.

1. **The question.** Can a cold reader answer the one-line question from the
   figure? Follow the arrows from the start: who initiates, what crosses, what
   comes back.
2. **Evidence.** Does every node and arrow match a cited source? Is anything
   drawn that the source does not show?
3. **Direction.** Does the main path read left to right in one pass, with
   branches beside their owner and no `layout:"vertical"` on a flow?
4. **Labels.** Is every label whole: no cut node label, no edge label missing
   from the drawing, no card text leaving its card, no text the screenshot
   reports as too small at 390px?
5. **Zones.** Does every zone name a real boundary or lane, with every member
   inside it and every non-member outside?
6. **Accent.** Is the palette on the point alone, with the same meaning across
   the page?
7. **Caption.** Does the caption state the takeaway, and name what was left
   out?
8. **Controls.** Is every `stepper` interactive and wired to something that
   changes? Is every `interactive` or `explore` graph's selection read by
   another block?

Repair and re-render at most twice. If the second round still fails, simplify:
fewer nodes, shorter labels, a split. "Findings-clean" means the checks passed;
"looks right" requires having looked.


## References in this skill

Open only the one the task needs.

- [reference/diagramming.md](reference/diagramming.md): drawing a diagram well: what to draw, labelled arrows, a shared grid, sizing, captions and centring
- [reference/interaction-levels.md](reference/interaction-levels.md): static, interactive or explore, and how block version pins work
