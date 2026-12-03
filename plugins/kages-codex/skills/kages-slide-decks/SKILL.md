---
name: kages-slide-decks
description: "The presentation form: a whole-Kage slides kind composed from normal blocks, with layouts, a slide rail, fullscreen, presenter notes and a timer. Also covers the legacy embedded deck block. Read before building a talk, pitch, review or walkthrough; use report-kages or answer-pages for scrolling documents."
---

# Slide decks

## Whole-Kage slides (new presentations)

Use document `kind:"slides"` with root block id `slides`, a `slides` block with
`props.label` and an ordered `slots.children` list. Each child is a normal `slide`
block: `props:{title,layout,notes?,palette?}`, `slots:{children:[blockIds],secondary?}`.
Contents are ordinary blocks from the system: charts, diagrams, raster images,
tables and text. The flat block map, ids, signatures and patch operations stay the same.
Core 1.25+, Ledger 2.22+ and Atelier 1.21+ support this kind. Start from
`block-presentation`; page Kages omit kind (or use page).

Layouts: title and section may have no body. content, media, quote and big-number
require children. two-column requires both children and secondary; all other
layouts reject populated secondary. Up to 60 slides, 40 rendered content blocks
per slide; title <=160 chars and notes <=8000. Structural metadata stays literal;
put bindings/repeats inside content instead. Do not name the root block `root`:
it collides with the structural claim key. The validator warns about that choice.

The stage is fixed 16:9, uniformly scaled on phones; controls stay native size.
Dense charts need landscape/fullscreen. Render every slide and split clipped
content. Normal audience view omits notes; Presenter view shows current/next,
notes and start/pause/reset timer. Next is an inert preview. Notes are signed
content available to every reader, including shared-link viewers; speaker notes
are not private. Present needs a trusted
click; embed fullscreen also requires delegation by its embedding host.

CLI: `kages from-markdown talk.md --kind slides --create` (from-outline is an
alias). Standalone `---` breaks slides outside code fences/frontmatter, including
a setext heading underline (`Heading` followed by `---`); use `## Heading` instead.
A heading-only
opening becomes title, subsequent heading-only segments section. REST/MCP use
`outline_to_kage` with `{markdown,docKind:"slides"}`, then `create_kage` with `{doc}`.
Patch notes at `/blocks/<slideId>/props/notes`; reorder the root's
`/blocks/slides/slots/children`. The latter is governed by the slides block claim;
changing document `/kind` is structural and governed by the `root` claim.

Dedicated opt-in links use `#3~mode=presenter`, with optional `~view=<shared-state JSON>`
last. Wrong order/duplicates are ignored as a whole. Embedded cards keep navigation
local. Export JSON, Markdown (without notes), artifact HTML, or use the shared
page's Print / save PDF view: one slide per landscape page. PPTX is out of scope.
For screenshots use `kages screenshot talk.kage.json --slide 2 --view presenter`
or local MCP `render_kage` with slide/view. Screenshots of present mode do not prove
native fullscreen: the browser test uses real trusted input for that.

## Legacy embedded deck block

Use the `deck` block (core 1.20+, ledger 2.17+, atelier 1.16+). It shows one
slide on a fixed-ratio stage with Previous and Next, a rail of slide buttons,
arrow, Page, Home and End keys, and optional speaker notes. The shown slide is
the public output `index`, so a progress label can bind to it. Start from the
`platform-review-deck` example through `get_authoring_guide`.

## Choose it only for a presentation

A reader who scrolls wants `kages-report`. A gallery of unordered pictures is a
`carousel`. Use a deck when the order is the argument, someone will present it,
or the audience will advance it themselves. Set `brief.mode` to `experience`.

## Slide model

`slides` is an array of up to 60 objects. Every field is optional text.

| layout | uses | for |
| --- | --- | --- |
| `title` | eyebrow, title, text | the opening, once |
| `section` | eyebrow, title | a divider between parts |
| `content` (default) | eyebrow, title, text, items, src | one idea with up to 8 short points |
| `split` | eyebrow, title, text, items, src, alt | words beside a picture |
| `quote` | title, quote, cite | one attributed line |
| `stat` | eyebrow, title, value, caption | the one number that matters |

Also `notes` (shown under the stage when the block has `notes:true`),
`ratio` (`16:9` default, `4:3`) and `palette` for a region tint. Strings are
cut at 600 characters and items at 8; the cut is silent, so write inside it.

## The shape of a good deck

1. **Open with the result.** The title slide states what the talk concludes, in
   a line. A reader who sees only slide one is correctly informed.
2. **One idea per slide, stated as the title.** "Median deploy fell from 31 to
   9 minutes" beats "Deploy performance". Items support the title; they do not
   repeat it.
3. **About one slide a minute at most.** Cut before you shrink. Eight short
   items is a ceiling; three is usually right.
4. **Numbers and quotes get their own slide.** Use `stat` for one figure with
   its denominator and period in the caption, and `quote` for one attributed
   line. A figure you cannot source is labelled as an example or removed.
5. **Pictures carry a point.** Use `split` with `src` and a descriptive `alt`.
   Image sources follow the `image` block's passive rules; no remote tracking
   or script URLs.
6. **Notes hold the speaking part.** Put what you would say, sources and
   timings in `notes`; the slide holds only what the audience reads.
7. **End with the ask or the next step**, not "Thank you".

## At rest

The deck is complete without interaction: slide one is visible, and every slide
title is in the rail, so a skimmer sees the whole argument. Do not hide content
behind the second slide that the page's summary needs. If the talk matters
beyond the room, put the same findings in a `kages-report` page and link it.

## Presenting it elsewhere

`export_kage` with `format:"artifact"` turns the deck into a page Claude's Artifact
tool can publish (see `kages-artifact-design`). Pictures must be base64 raster data
there, because remote images are blocked in that frame.

## Review

`render_kage` shows the first slide only. To check others, create temporary
copies with `index` set to each slide, or read the rail. Look for text that
fills the stage edge to edge (shorten it), a title longer than two lines, and a
picture that is cropped away from its point. Follow `kages-visual-review` and
`kages-artifact-design`; one pass, then publish.
