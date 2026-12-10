---
name: artifact-art-direction
description: "Designing expressive, interactive Kages: semantic palettes, responsive diagrams, purposeful controls, and rendered review. Read when changing authoring guidance or creating a visual starter."
---

# Artifact art direction

Default to the report form (`report-kages`) for a general Kage: a plain
reading page with the verdict, evidence and next steps visible. Choose a
specialized form only when its reader task earns a different shape.
Before assembling blocks, choose the audience, the task, the visual hierarchy,
and the interaction that helps the reader complete the task. A colorful page
with inert controls is still unfinished.

Use `section` palette (`ocean`, `mint`, `violet`, `amber`, `rose`, or `inherit`)
by meaning. Carry the same role color from diagram to explanation. These
palettes provide contrast-checked light/dark tokens; do not hardcode raw colors
into document data. `scale:hero`, `level:1`, and `backdrop:wash` create a strong
opening. Keep ordinary chapters quieter. `inherit` preserves workspace branding.

Draw figures as a `boundary-diagram` (`diagram-authoring`): zones for real
boundaries, cards with a title and mono detail lines, orthogonal edges with
short labels, one card in the role colour that carries the point. Its
coordinates are authored, so the figure reads the way the question does and
scrolls at full size on a phone. The auto-layout `diagram` block is only for a
large graph the reader explores. Avoid a giant architecture map when several
small figures would explain the relationships better.

Most figures stay static with the takeaway in the caption; the static →
interactive → explore ladder is `graph-interaction-levels`, and lint
(`selection-unused`, `needless-explore`) holds the floor. When the reader
should pick a part and read about it, keep the figure static and put a
labelled `choice` beside it, bound to the state that drives the detail panel
(the `reader-account-explorer` starter). Give controls a consequence, an
alternate state, and reset.

Validate and lint, then screenshot at 390 and 1200 pixels and in dark mode.
Inspect the images; test the primary interaction, changed result and reset in
a browser. State explicitly if a check could not run. Hidden responsive SVGs
must be excluded from text-size measurements.

A versioned component must render through the bundle's `implementation(ref)`
lookup: export-name derivation loses the version, and role resolution follows
the current system rather than a signed lockfile. Preserve old implementations
and use the legacy resolver only for older bundles without this accessor.

Authoring skills should stay short. Put catalogs and worked examples in linked
reference files and ship them together through plugins, installation, CLI pack
export, HTTP and MCP resources. Never leave a reference that only works in one
harness.
