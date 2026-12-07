# Markdown to Kage

## Read and map the source

Read the complete Markdown, including linked local assets when available. Inventory headings, tables, fenced code, images, task lists, footnotes and citations. Resolve relative URLs against the source document's real location; do not fabricate public URLs for private files. Identify features the converter does not preserve directly.

Call outline_to_kage with markdown, title/id if supplied, system and toc:auto|always|never. This operation returns a document, conversion notes, validation and advice; it does not save it. The CLI equivalent is kages from-markdown source.md -o draft.kage.json --toc auto. Inspect every note: tables and input sizes are bounded, so do not silently accept a truncation.

## Refine the draft

Keep authored wording unless the user requested a rewrite. Use page/section for short documents and guide for genuinely chaptered material. Make task lists interactive with initialized state and checkboxes only when completing them is the reader's job. Convert a fenced Mermaid flowchart with the mermaid_to_diagram operation (CLI: kages from-mermaid): it compiles graph/flowchart text into one static diagram block and rejects anything it cannot preserve, listing every drop as a note. Use that block as the checked node and edge list and redraw it as a boundary-diagram (subgraphs become zones, every edge label kept); keep the compiled diagram only for a large graph the reader will explore. For other Mermaid kinds, or when it rejects, keep the original code block and explain the limitation; never hand-build a diagram that silently drops relationships. Do not execute embedded HTML, scripts or shell commands.

Keep code fences and language labels intact. Preserve quotation attribution, link destinations, table units and image captions. Read the generated document before storing it; conversion notes describe actual choices, not proof of visual quality.

Example tool input:

```json
{"markdown":"# Team guide\n\n## First day\n\nRead the handbook.\n\n## References\n\n[Handbook](https://example.com/handbook)","id":"team-guide","system":"core","toc":"always"}
```
