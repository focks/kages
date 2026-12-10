// Worked boundary-diagram figures for the jobs agents draw most often after an
// architecture map (see architecture-explainer): a guard flow and an ERD. They
// exist so the kages-visuals guidance has a validated, rendered example of
// each recipe: main path on one row, deny branches directly below their check,
// header cards with one mono line per column, and foreign keys drawn from the
// column's own row. Coordinates follow the grid in kage-diagramming; changing a
// card width means re-deriving every port and label position that sits on it.
import type { KageDoc } from "../engine/types.ts";

type Line = { text: string; y: number; font: "mono"; align?: "end"; emphasis?: "accent" };
const mono = (text: string, y = 60): Line => ({ text, y, font: "mono" });

/** One header card per table: each column a name line and a right-aligned type line on the same baseline. */
function table(id: string, x: number, columns: [string, string][], accent?: string) {
  const lines = columns.flatMap(([name, type], row): Line[] => {
    const y = 74 + 22 * row;
    const emphasis = name === accent ? { emphasis: "accent" as const } : {};
    return [{ text: name, y, font: "mono", ...emphasis }, { text: type, y, font: "mono", align: "end" }];
  });
  return { id, x, y: 20, width: id === "kage_versions" ? 320 : 280, height: 64 + 22 * columns.length, title: id, header: true, lines };
}

const GUARDS = [
  { id: "auth", title: "Authenticate", line: "session or token", outcome: "401", why: "unauthorized", deny: "no session" },
  { id: "limit", title: "Rate limit", line: "60 per minute", outcome: "429", why: "too many requests", deny: "over limit" },
  { id: "role", title: "Authorize", line: "role ≥ editor", outcome: "403", why: "forbidden", deny: "missing role" },
];

/** Guard flow: request → three checks → handler on one row; every refusal drops straight down to its status. */
function guardFlow() {
  const x = (column: number) => 20 + column * 240;
  const main = [
    { id: "request", x: x(0), y: 20, width: 180, height: 84, title: "Request", lines: [mono("POST /api/orders")] },
    ...GUARDS.map((g, i) => ({ id: g.id, x: x(i + 1), y: 20, width: 180, height: 84, title: g.title, lines: [mono(g.line)] })),
    { id: "handler", x: x(4), y: 20, width: 180, height: 84, title: "Handler", lines: [mono("writes the order")] },
  ];
  const outcomes = GUARDS.map((g, i) => ({ id: g.id + "-no", x: x(i + 1), y: 200, width: 180, height: 84, title: g.outcome, palette: "rose", lines: [mono(g.why)] }));
  const order = main.map((c) => c.id);
  const path = order.slice(1).map((to, i) => ({ from: order[i], to, fromSide: "right", toSide: "left" }));
  const denials = GUARDS.map((g, i) => ({ from: g.id, to: g.id + "-no", fromSide: "bottom", toSide: "top", label: g.deny, labelX: x(i + 1) + 100, labelY: 158 }));
  return {
    type: "boundary-diagram",
    props: {
      label: "An API request passes three checks before the handler runs",
      caption: "Each check either passes the request to the right or refuses it with its own status below; only a request that clears all three reaches the handler. Limits are illustrative.",
      width: 1180, height: 304, cards: [...main, ...outcomes], edges: [...path, ...denials],
    },
  };
}

/** ERD from supabase/migrations/20261024000000_normalized_model.sql: every physical column, keys marked, parents on the left. */
function erd() {
  const cards = [
    table("workspaces", 20, [["id  PK", "text"], ["rev", "bigint"], ["meta", "jsonb"], ["updated_at", "timestamptz"]]),
    table("kages", 420, [["workspace_id  PK FK", "text"], ["name  PK", "text"], ["head_seq", "bigint"]]),
    table("kage_versions", 820, [["workspace_id  PK FK", "text"], ["name  PK FK", "text"], ["seq  PK", "bigint"], ["uuid", "text"], ["state", "text"], ["visibility", "text"], ["record", "jsonb"], ["created_at", "timestamptz"]], "record"),
  ];
  // Ports sit on the key rows: row r's centre is (74 + 22r − 6) / height down the card.
  return {
    type: "boundary-diagram",
    props: {
      label: "workspaces, kages and kage_versions with their keys",
      caption: "Every version row keeps the full signed record, so kage_versions is the table that grows; kages only points at its head. Columns from the normalized-model migration.",
      width: 1160, height: 280, cards,
      edges: [
        { from: "kages", to: "workspaces", fromSide: "left", toSide: "right", fromPort: 68 / 130, toPort: 68 / 152, label: "n:1", labelX: 348, labelY: 80 },
        { from: "kage_versions", to: "kages", fromSide: "left", toSide: "right", fromPort: 79 / 240, toPort: 79 / 130, label: "n:1", labelX: 748, labelY: 91 },
      ],
    },
  };
}

/** Fresh documents on every call, like every other example group. */
export function figureExamples(system = "core"): KageDoc[] {
  const doc = {
    kages: "1.0", id: "figure-patterns", title: "Figure patterns — a guard flow and an ERD",
    system: system + "@" + (system === "ledger" ? "2" : "1"), root: "root",
    brief: { mode: "read" },
    blocks: {
      root: { type: "page", props: { width: "wide", gap: 8 }, slots: { children: ["intro", "flow-section", "erd-section"] } },
      intro: { type: "section", props: { title: "Two authored figures", description: "Boundary diagrams drawn on a grid: the main path on one row, branches below their owner, short labels beside their own edge, one accent.", inset: 0 } },
      "flow-section": { type: "section", props: { title: "What stops a request", level: 2, inset: 0, gap: 4 }, slots: { children: ["guards-note", "guards"] } },
      "guards-note": { type: "rich-text", props: { nodes: [{ kind: "paragraph", text: "Read the top row left to right: that is the path a request takes when every check passes. Each refusal sits directly under the check that makes it, so no line crosses another." }] } },
      guards: guardFlow(),
      "erd-section": { type: "section", props: { title: "Where a version is stored", level: 2, inset: 0, gap: 4 }, slots: { children: ["tables-note", "tables"] } },
      "tables-note": { type: "rich-text", props: { nodes: [{ kind: "paragraph", text: "Parents sit on the left. Each foreign key leaves its child table from the row of the key column and points at the parent key it references." }] } },
      tables: erd(),
    },
  };
  return [doc as unknown as KageDoc];
}
