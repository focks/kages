# CSV, spreadsheets and JSON to Kage

## Parse and profile before designing

Read the actual dataset with an available parser. CSV/TSV needs a real delimiter-aware parser that supports quoted delimiters, quoted newlines and escaped quotes; never split lines or cells by commas. Python's csv module is sufficient for local CSV/TSV. For XLSX use an available workbook reader and identify the sheet, formulas versus cached values, merged headers and date system. If that tool is absent, request a CSV export instead of pretending the workbook was parsed. JSON inputs must be parsed as data, never evaluated.

Record row count, column names, missing counts, duplicate headers/IDs, numeric/date ranges and a few actual rows. Keep identifiers such as 00123 as strings. Missing values are not zero. Preserve negative values, precision, units, currencies and the original date/time-zone meaning. Detect delimiter/encoding ambiguity rather than silently changing it. Keep formula-looking cells as strings; never execute them. For nested JSON choose explicit records and document any flattening; preserve parent/child IDs.

## Compose an honest explorer

Start from the curated review-brief reading format with an evidence table. Use the advanced evidence-workbench example only when the reader needs cohort filtering, CSV import or linked analysis. Keep an accessible data-grid/table with exact values, then add the one chart that best answers the reader's question: bars for category comparison, lines for a real ordered time/period axis, scatter for two numeric measures, histogram for a distribution. Read the relevant contracts before creating chart data. Do not infer trends from unordered rows or average percentages without their denominator.

Use the same colorDomain for the same categories in every chart. Keep a static table or chart beside its claim by default. If the task earns an analytical canvas, put the main chart in lead and filters/source notes in actions/support. Bind filters, counts, charts and the table to the same dataset; initialize state and wire a reset that restores all related selections. Preserve an explicit empty result. Give alternative analyses tabs instead of a long stack of charts.

For reader-supplied data, use csv-import and update source labels after import. That block previews and emits data in the session; it is not a server upload/parser or a promise of persistence. For a fixed source, store a bounded real dataset in doc.data. Inspect contract limits before embedding large data; never silently sample. If aggregation is requested, disclose the grouping/filter and reconcile totals back to source rows.
