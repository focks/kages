---
name: kage-diagramming
description: "Draw diagrams in a Kage the way Claude's artifact-diagramming skill draws inline SVG, translated to Kages blocks: when a picture earns its place, depicting the mechanism, comparing options by their difference, labelled arrows, and the layout mechanics (block choice, canvas sizing, a shared grid, label placement, captions, centring) that keep a figure legible in both themes. Read before putting any diagram in a Kage."
---

# Kage diagramming

This is Claude's own artifact-diagramming skill rewritten for Kages. The first
half (what to draw) carries over unchanged in spirit. The second half replaces
hand-written SVG with the blocks that draw it, and records the measured
pitfalls of those blocks. Block choice and density rules live in
`diagram-authoring`; palettes and interaction in `artifact-art-direction`;
page design in `kage-design`.

Draw as the engineer who has to live with the decision, not as a decorator. A
diagram earns its place when it lets a cold reader see a mechanism they would
otherwise assemble from prose: where data flows, which components talk, what
changes between two options, what state a request moves through. If a sentence
says it faster, write the sentence.

## What to draw

**Depict the mechanism, not its name.** A card titled "cache" says less than
the prose; the path a request takes through it, the two stores it sits between
and the arrow that disappears without it say what words can't. Show the parts
the argument hinges on: the boundary crossed, the hop added, the data that
moves. Leave out the rest.

**Comparing options? Draw the difference.** Put the two architectures side by
side, or before and after, so the reader can point at the edge each option adds
or removes. A separate card per option with nothing connecting it to the system
is a restated list, not a comparison.

**Match complexity to the stakes.** A one-hop question is three cards. A
migration that reroutes writes through a queue needs the queue, the writer, the
reader and the ordering arrow. No forced minimalism, and no inventory of the
whole system either.

**Label the arrows.** An unlabelled arrow means "related somehow"; `writes`,
`validate, then sign`, `on push` is information. In a plain sequence the order
already says "then", so label only the arrows that carry a condition or a
payload. A legend is worth it only when an encoding repeats (a palette per
layer, dashed for optional); otherwise put the meaning on the mark.

## Mechanics in Kages

Agents never write SVG here. The blocks below draw it; these rules keep the
result as deliberate as a hand-drawn figure.

- **Draw figures as a `boundary-diagram`.** It is authored: zones, cards,
  ports and routed edges at coordinates you choose, so the figure reads the way
  the question does. It is the default for architecture, flows, pipelines,
  approval and guard flows, lifecycles, sequences, navigation maps and ERDs.
  The auto-layout `diagram` block picks its own ranks and rows, cannot draw a
  boundary, and its labels shrink or drop when the column is narrow; keep it
  for the one job it is better at, a graph of nine or more nodes the reader
  explores (`explore:true`). `scene` is for custom geometry. A plan or order of
  work is a numbered `table` or `timeline`, never a `stepper` (see
  `diagram-authoring`).

- **Plan on a grid before coordinates.** Write the rows and columns first:
  main path on one row, branches and stores in the row above or below their
  owner, a corridor row (40-60 units) for returns and long jumps. Then one card
  width per column (say 200-280), one gap (60-120, wider where an edge label
  sits), and `x = margin + column × (width + gap)`. Zones wrap their members
  with 20-24 units of padding and a 36-unit band at the top for the label.
  Edges between neighbours need no `via`; an edge that changes row gets one
  elbow at the gutter's centre; a return gets two, out into the corridor and
  back.

- **Size the canvas to the page, then let it fit.** A `boundary-diagram`
  centres in its column and scales down to fit, to no less than 72%; below that
  it scrolls, and on phones it scrolls at full size. Draw it to read at full
  size: about 1100-1300 canvas units on a `wide` page and about 700 on a
  `reading` page. Choose width and height for the content, not a preset; wide
  flows read left to right, layered stacks top to bottom. A drawing beside its
  explanation in a `split` on a `wide` page gets about half the column: draw it
  at about 500-600 units so it fits its pane without scrolling. On a `reading`
  page a pane is under 400px, too narrow for most drawings, so give the figure
  the full column there or move the page to `wide`.

- **Draw like the page, not a separate canvas.** 1.2.0 draws in the page's own
  colours: rounded cards, 1px outlines, fine teal arrows. Leave edges without a
  palette so they read as plain references; give a palette to one card that
  carries the point. For a table-like card (a database table, a record type),
  set `header: true` to shade the title row, start its lines at y 74, step 22
  per row, make the card `64 + 22 × rows` tall, and put a type or value column
  on lines with `align: "end"` so it sits against the right edge.

- **A table is a header card (ERD).** One card per table, `header: true`,
  the table name as `title`. One mono line per column, the name at the left and
  the type on a second line at the same `y` with `align: "end"`; mark keys in
  the name (`id  PK`, `workspace_id  FK`). Start at y 74, step 22, height
  `64 + 22 × columns`. Put the column that carries the point in `emphasis:
  "accent"`. Draw each foreign key as an edge from the child card's side, with
  `fromPort` at that column's row `(y − 6) / height`, to the parent's key row,
  and label it with the cardinality (`n:1`). Place tables in reading order of
  the joins, parent on the left.

- **Lanes for sequences and before/after.** For who-calls-whom, or today
  against target, give each lane one horizontal band (a zone, or a row of
  cards at one `y`), the same card width and gap in every lane, and the parties
  in the same left-to-right order. Steps that exist in only one lane leave a
  visible gap in the other, so the reader sees what was removed.

- **Navigation maps and guard flows.** For an app's screens, give each area
  its own zone (the tabs, the main flow, what sits behind a menu), cards with
  the screen's name and at most one mono line (`PIN-gated`), entries from the
  tabs into the flow by short elbows, a menu's pages off one vertical spine, and
  long jumps (a home card straight to a result) through the corridor above the
  zones. For a guard flow, put the checks on one row in the order they run,
  each card's mono line naming its condition, and drop every deny edge to an
  outcome card directly below its check.

- **Theme through palettes, never literals.** Colour comes from a card's or
  edge's `palette` (ocean, mint, violet, amber, rose) and the system's tokens,
  so light and dark both work. Give a palette to the one thing that carries
  meaning (the failed step, the policy boundary), or one per layer when the
  layers are the point, and say which in the caption or a short key.

- **Arrowheads come with the edge.** Set `arrows` to `end` (default), `both` or
  `none`, and `style` to `dashed` or `dotted` for optional or asynchronous
  paths. Do not draw arrows out of cards or text.

- **Keep text legible and short.** From `boundary-diagram` 1.2.0 card titles
  render at 18px and mono lines at 14px, so a title character is about 10 canvas
  units and a mono character about 8.5 (1.0/1.1: 11 and 9). Budget card widths
  from that: `width = 40 + 10 × title length` and each mono line at most
  `(width − 40) / 8.5` characters. Split a long
  sub-line over two lines rather than letting it run out of the card; the
  render check reports text that leaves its card. Explanatory sentences belong
  in the `caption`, not in the drawing.

- **Align to a grid.** Use one card width per row and one gap, and put each
  card in a column under the one it connects to, so edges run straight. Set a
  `fromPort`/`toPort` exactly at the card centre `(centreX − cardX) / width`;
  a port a few units off draws a visible slant. Even gaps and shared baselines
  are most of what makes a figure read as deliberate.

- **Place edge labels where they fit.** `labelX`/`labelY` are the start and
  baseline of the text, not its centre. Put a label beside a vertical line
  (start it about 10 units to the right) or above a horizontal one. A gap
  narrower than the text (30 to 70 units between cards) cannot hold a label:
  move the meaning into a card line or the caption. Zone labels sit at the zone's
  top left, so route edges clear of them or shorten the label.

- **One figure, one claim.** Every diagram has a `label` (its accessible name)
  and a `caption` that states what the picture shows, for example "Rose marks
  the gate that failed". The section around it can explain; the figure should
  not need to.

- **Centre the figure in one column.** Put diagrams on a `reading` or `wide`
  page, never `full`, so the figure, its caption and the prose around it share
  one centred column (see `kage-design`).

- **Render and review.** Render with `kages screenshot` at the page's
  desktop width and at 390, in light and dark, and run the diagram review in
  `diagram-authoring`. Repair at most twice, then simplify instead.

The method behind these mechanics (choosing the type from the question,
tracing evidence, direction, one accent, the review checklist) is in
`diagram-authoring`.
