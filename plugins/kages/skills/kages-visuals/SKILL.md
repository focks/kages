---
name: kages-visuals
description: Pick and draw the right figure in a Kage (diagram, boundary diagram, scene, chart, timeline, stepper) with real labels, layout and the right level of interactivity. Use before adding any diagram, chart or illustration.
---

# Kages visuals

A diagram earns its place when the *shape* carries meaning a list cannot:
branches, boundaries, cycles, who-calls-whom. If the content is a plain
sequence or a ranking, use `list`, `stepper`, `timeline` or a chart instead.
(Discipline adapted from Archify — github.com/tt-a1i/archify — re-grounded in
Kages blocks; palette and interaction rules are in `kages-design/reference/art-direction.md`.)

Read `kages-visuals/reference/diagramming.md` first for what to draw and the layout mechanics (sizing, grid, labels, captions, centring).

## Pick the block from the subject

| Subject | Block |
| --- | --- |
| Components and services with automatic placement | `diagram`; `group` per layer/boundary |
| Authored system boundaries, rich cards, nested endpoints | `boundary-diagram`; explicit zones/cards and routed edges |
| A process with gates and branches | `diagram`; the happy path is the longest chain, branches hang off it |
| States and transitions, retries, terminal states | `diagram`; terminal nodes get their own palette |
| Call order between parties | `stepper` beside a `diagram` (pattern below) |
| Where data or money moves | `diagram` with edge labels naming the payload |
| Timestamped events | `timeline` |
| Quantities, durations, comparisons | a chart block — never rectangles in a `scene` |
| Custom geometry (floor plan, annotated figure) | `scene`, token colors only |

Never draw a table of fields as a diagram (`table` does it better), and never
fake a chart with shapes: chart blocks carry the accessible data table for free.

## Importing Mermaid

Do not hand-copy a fenced Mermaid flowchart: run `kages from-mermaid <file>`
(operation `mermaid_to_diagram`). It compiles `graph`/`flowchart TD|LR` —
labelled edges, chains, `&` fans, `subgraph` → `group` — into one **static**
`diagram` block, lists every drop as a note (shapes, styles, `click`), and
rejects whole anything it cannot preserve: other diagram kinds, unknown lines.
A rejection means keep the original as a `code` block and say why. After an
import, add palettes by role and a caption takeaway, and climb the
`kages-visuals/reference/interaction-levels.md` ladder only if the selection will drive something.

## Sketching with Archify first

When the user has Archify installed (the `archify` skill, https://github.com/tt-a1i/archify),
you may use it to explore a system before you build the Kage. It traces a
codebase or a rough description into a layout-checked architecture, workflow,
sequence or ERD sketch, and is a quick way to settle the nodes, edges and
groups. Then build the Kage from that structure: a `diagram`, `boundary-diagram`
or `scene` block with the same nodes and edges, or a Mermaid flowchart run
through `kages from-mermaid`. Archify writes standalone HTML, and a Kage renders
only declared blocks. Never paste, embed or link Archify's HTML as the Kage's
picture, and keep its claims to what the repository shows (see the honesty
rules below).

## Flows and cards in `diagram` 1.6

A pipeline or other DAG reads left to right when every rank fits the
container, and top to bottom by rank when it does not; branches sit side by
side in their rank. Give each node an optional `detail`: one short mono line
(a command, protocol or file) under its label, the way Archify's cards carry
a sub-line. The accent stripe appears only on a node with a `palette`, so set
one only where the colour means something, such as the step that failed.
Documents pinned to 1.5.0 keep the old two-column renderer until a new
version is saved.

## Density and label rules for `diagram`

- **Let auto layout place nodes.** It layers DAGs by edges and goes vertical on
  narrow containers. For this auto-layout block, explicit `x`/`y` retains an older renderer. For
  authored boundaries and heterogeneous cards use `boundary-diagram` instead.
  Shape auto-layout pictures through edge structure,
  `group` and the `layout` prop (`horizontal`, `vertical`, `tree`, `swimlane`,
  `sequence`), not coordinates.
- **Color by role, not decoration.** Give nodes and edges a `palette`
  (`ocean`/`mint`/`violet`/`amber`/`rose`) per *role*, reuse the same palette in
  the section that discusses that role, and name each `group` — grouped,
  palette-coded nodes are most of what makes a diagram read at a glance.
- **Static is the default.** Most diagrams are read, not operated: put the
  takeaway in the `caption` and stop. Add `interactive:true` only when the
  selection drives another block, and `explore:true` only for big or grouped
  graphs — the ladder, and the lint rules that enforce it, live in
  `kages-visuals/reference/interaction-levels.md`.
- **One dominant direction.** The main journey is one chain of edges; side
  concerns branch off rather than weaving through it.
- **Edge labels name the action or payload** ("signs", "snapshot JSON"), three
  words or fewer. A label that repeats both node names says nothing; minor
  edges go unlabelled.
- **6–12 nodes per diagram.** Over that, split: one overview plus per-area
  diagrams in `tabs` or an `accordion`. Several small diagrams beat a giant map.
- **A legend when palettes mean something**: a short `badge` row above the
  diagram, same wording as the prose.

## Authored boundaries: `boundary-diagram`

Choose this static form when placement carries meaning: asymmetric deployment
zones, cards with code and prose, stacked rows or table cells, and connections
to a particular child. Use `diagram` when graph structure should place nodes.
Use `scene` for geometry that is not a system of cards and connections.

Read the installed `boundary-diagram` contract. Set canvas `width`/`height`,
`zones` and `cards` with globally unique `id`, `x`, `y`, `width`, `height`.
Children use parent-relative coordinates; card text uses literal `title`,
`subtitle`, `lines:[{text,y,font:"mono"|"sans",x?,emphasis?:"accent"}]` and `rules:[y]`.
All positions use canvas units; dimensions must fit the parent. Zone `label`
is monospace; author uppercase words explicitly to preserve case in identifiers.

Edges name a card or child through `from`/`to`, plus `fromSide`/`toSide`
(`left`, `right`, `top`, `bottom`). Ports are fractions along a side, default .5.
Use canvas-coordinate `via:[[x,y]]` for orthogonal elbows, and `labelX`/`labelY`
for literal monospace edge labels. Choose `style:solid|dashed|dotted`,
`arrows:none|end|both` and semantic `palette:ocean|amber` for request/write
connections. Dashed or dotted child outlines identify planned components.
Without a workspace design, the technical theme supplies checked light/dark
tokens. A pinned workspace design supplies its own colours. No document colours.
Use per-line `emphasis:"accent"` explicitly; line position never implies emphasis.
Unknown nested keys, orphan label positions and zero-length route segments fail
validation. A drawing needs at least one zone or card, with at most 2000
rectangles total. Sibling and non-nested cards/cells cannot overlap; zones are
exempt. Put cell text in the cell, not in parent lines behind its rectangle.
Screenshot findings report rejected drawings, text extending outside a card or
canvas, and text hidden by later opaque rectangles.

The complete neutral example ships as
`reference/examples/system-boundary-example.kage.json` in the full example
library; its source is `docs/examples/boundary-diagram.kage.json`. The installed
contract schema describes line, rectangle, child and edge properties.
On a phone the focusable figure scrolls internally at its authored size, keeping
text readable and the page fixed. Inspect both ends of the scroll region;
no card may truncate its text. Keyboard focus and arrow scrolling must work.
This is authored geometry, not the older `diagram` coordinate renderer.

## Rules for `scene`

- Token colors only — that is what survives dark mode and workspace designs.
- Every meaningful shape gets a `label`; decorative ones don't.
- Text must still read at 390 px width; if it only reads at 1200 px it fails
  on a phone.
- Reach for `scene` only when the content is genuinely geometric; if it is
  nodes and edges, `diagram` is the block.

## Steps beside the picture

When a page *walks through* a flow (not for every diagram), pair an
interactive `stepper` with the diagram it describes — and wire it *both ways
through one state key*: the stepper's
`value` and the diagram's `selected` both bind to the same state, and each
one's event sets it. Walking the steps highlights the node; clicking a node
moves the steps. Drive a per-step detail block from the same key (`visible` on
`$eq`). A stepper that only changes text while the picture sits still is the
single most common way this pattern goes flat.

Give every chart near a diagram its context props too: `takeaway` (the
sentence the reader should leave with), `source`, `updatedAt`, and a
`colorDomain` listing category labels in one fixed order so colors stay stable
across every chart on the page.

## The gate: render before you hand off

1. Validate/lint to zero errors (`kages validate`, or the findings on save).
2. `kages screenshot <file> --width 390,1200 --dark -o shots/` — read the
   findings **and look at the images**: overlapping labels, clipped nodes, a
   diagram forcing sideways scroll at 390 px.
3. Repair and re-render, **at most two rounds**. If round two still fails,
   simplify — fewer nodes, shorter labels, a split — rather than nudging a
   third time.

Never claim visual quality you did not render. "Findings-clean" means the
checks passed; "looks right" requires having looked.

## Diagrams of real systems stay honest

- Trace the code first. Every node and edge corresponds to something you can
  point at — cite `file:line` in the prose or a `code` block beside the figure.
- Do not invent topology to balance a picture. State omissions in the caption.
- Illustrative numbers are labelled illustrative on the page; missing personal
  facts are asked for, not made up.


## References in this skill

Open only the one the task needs.

- [reference/diagramming.md](reference/diagramming.md): drawing a diagram well: what to draw, labelled arrows, a shared grid, sizing, captions and centring
- [reference/interaction-levels.md](reference/interaction-levels.md): static, interactive or explore, and how block version pins work
