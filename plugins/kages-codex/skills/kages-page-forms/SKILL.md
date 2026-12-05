---
name: kages-page-forms
description: "Starting shapes for a whole page: report, answer page, research brief, decision guide, field guide and slide deck, each with its rules and example. Use when deciding what kind of page a Kage should be."
---

# Kages page forms

A form is the starting shape of a whole page: what goes first, where evidence sits, and how alive the page is. Pick the form from the reader's job, read only its reference, start from its example, then author with the `kages` skill and check with `kages-review`. When unsure, it is a report.

| The reader wants to | Form | Reference | Example |
| --- | --- | --- | --- |
| Read a status, analysis, review or post-mortem | Report (the default) | [reference/report.md](reference/report.md) | [review-brief](../kages/reference/examples/review-brief.kage.json) |
| Get one question answered or one decision supported | Answer page | [reference/answer-page.md](reference/answer-page.md) | [review-brief](../kages/reference/examples/review-brief.kage.json) |
| Be convinced by a long, sourced case | Research brief | [reference/research-brief.md](reference/research-brief.md) | [research-brief](../kages/reference/examples/research-brief.kage.json) |
| Explore a technical choice with a calculator and a recommendation | Decision guide | [reference/decision-guide.md](reference/decision-guide.md) | built from an intake by decision_guide_to_kage |
| Revisit a handbook by chapter and search it | Field guide | [reference/field-guide.md](reference/field-guide.md) | [signal-field-guide](../kages/reference/examples/signal-field-guide.kage.json), [artifact-field-guide](../kages/reference/examples/artifact-field-guide.kage.json) |
| Watch it presented one slide at a time | Slide deck | [reference/slide-deck.md](reference/slide-deck.md) | [block-presentation](../kages/reference/examples/block-presentation.kage.json), [platform-review-deck](../kages/reference/examples/platform-review-deck.kage.json) |

Make a page only when asked for a page or a write-up; a chat answer, a one-liner or raw command output gets no Kage.

Examples live once, in the `kages` skill (linked above). Without local files call get_authoring_guide with path:"reference/examples/<id>.kage.json"; for a reference here call it with name:"kages-page-forms" and its path.
