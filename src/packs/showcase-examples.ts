// A complete editorial tool establishes a visual target for authoring agents:
// role colours persist from the diagram to its explanation, and every control
// changes an answer. Figures are illustrative inputs, never a quoted price.
import type { KageDoc, Expr } from "../engine/types.ts";

export const SHOWCASE_MODES: Record<string, "operate"> = { "reader-account-explorer": "operate" };

const S = (key: string): Expr => ({ $state: key });
const eq = (key: string, value: string): Expr => ({ $eq: [S(key), value] });
const change = (path: string, field = "value") => ({ change: [{ do: "set" as const, path, value: { $event: field } }] });
const source = (n: number, id: string) => ({ text: String(n), cite: id });

/** Fresh documents keep starter edits independent; all controls use the same pure runtime as other Kages. */
export function showcaseExamples(system = "core"): KageDoc[] {
  const full: Expr = { $or: [eq("account", "existing"), S("ownData")] };
  const monthly: Expr = { $round: [{ $mul: [S("hours"), S("days"), S("rate")] }, 1] };
  const selected: Expr = { $filter: { list: { $data: "roles" }, field: "id", equals: S("node") } };
  return [{
    kages: "1.0", id: "reader-account-explorer", title: "Reader accounts — share the data, understand the trade-off",
    system: system + "@" + (system === "ledger" ? "2" : "1"), root: "root",
    brief: {
      mode: "operate", audience: "A data provider considering access for an external consumer",
      job: "Understand ownership, decide which account fits, and explore warehouse usage.",
      primaryAction: "Change the consumer's needs and inspect the recommendation.",
      notes: "Violet = provider, ocean = access, mint = consumer, amber = usage. A role picker beside a static diagram anchors the explanation. Calculator defaults are illustrative, not rates or measurements.",
      evidence: [{ block: "flow", source: "https://docs.snowflake.com/en/user-guide/data-sharing-reader-create" }, { block: "recommendation", source: "https://docs.snowflake.com/en/user-guide/data-sharing-intro" }],
    },
    state: { node: "reader", account: "new", ownData: false, hours: 2, days: 22, rate: 1 },
    data: { allowance: 100, roles: [
      { id: "provider", title: "You own the relationship", palette: "violet", text: "The provider creates and manages the reader account, pays its credit charges, and supports its users." },
      { id: "share", title: "Access comes through a share", palette: "ocean", text: "The reader account consumes data only from the provider that created it." },
      { id: "reader", title: "They query. You fund the compute.", palette: "mint", text: "The consumer can query shared data without a Snowflake licensing agreement. Uploading data, changing it, and creating shares are restricted." },
    ] },
    blocks: {
      root: { type: "page", props: { width: "wide", inset: 8, gap: 8 }, slots: { children: ["hero", "flow-region", "decision", "usage", "handoff", "sources"] } },
      hero: { type: "section", props: { eyebrow: "Snowflake / Reader accounts", title: "Your data. Their questions. Your compute bill.", description: "See who owns what, decide whether a reader account fits, and see how warehouse usage changes the commitment.", level: 1, scale: "hero", palette: "ocean", tone: "accent", backdrop: "wash" }, slots: { children: ["hero-note"] } },
      "hero-note": { type: "text", props: { variant: "caption", text: "An interactive field guide · Pick a role. Change a scenario. See what follows." } },
      "flow-region": { type: "section", props: { eyebrow: "01 / The relationship", title: "Three roles. One responsible provider.", inset: 0, gap: 4 }, slots: { children: ["flow", "role", "detail"] } },
      flow: { type: "boundary-diagram", props: {
        label: "Provider account grants access through a share to a reader account",
        caption: "The provider owns and pays for the reader account; the reader only sees what the share exposes. Each role keeps its colour throughout this guide.",
        width: 1040, height: 128,
        cards: [
          { id: "provider", title: "Provider account", x: 20, y: 20, width: 240, height: 84, palette: "violet", lines: [{ text: "owns, pays credits", y: 60, font: "mono" }] },
          { id: "share", title: "Share", x: 400, y: 20, width: 240, height: 84, palette: "ocean", lines: [{ text: "read-only objects", y: 60, font: "mono" }] },
          { id: "reader", title: "Reader account", x: 780, y: 20, width: 240, height: 84, palette: "mint", lines: [{ text: "queries only", y: 60, font: "mono" }] },
        ],
        edges: [
          { from: "provider", to: "share", fromSide: "right", toSide: "left", label: "grants access", labelX: 274, labelY: 54 },
          { from: "share", to: "reader", fromSide: "right", toSide: "left", label: "shared data", labelX: 662, labelY: 54 },
        ],
      } },
      role: { type: "choice", props: { label: "Read about a role", options: [{ value: "provider", label: "Provider account" }, { value: "share", label: "Share" }, { value: "reader", label: "Reader account" }] }, bind: { value: S("node") }, on: change("node") },
      detail: { type: "section", props: { level: 3, tone: "accent", gap: 3 }, bind: { title: { $item: "title" }, palette: { $item: "palette" } }, repeat: { each: selected, key: "id" }, slots: { children: ["detail-copy"] } },
      "detail-copy": { type: "rich-text", bind: { nodes: [{ kind: "paragraph", runs: [{ text: { $item: "text" } }, source(1, "reader")] }] } },
      decision: { type: "section", props: { eyebrow: "02 / The fit", title: "Start with what the consumer needs.", inset: 0, gap: 6 }, slots: { children: ["decision-split"] } },
      "decision-split": { type: "split", props: { ratio: "equal", gap: 8 }, slots: { start: ["questions"], end: ["recommendation", "decision-source"] } },
      questions: { type: "stack", props: { gap: 6 }, slots: { children: ["account", "own-data", "reset-choice"] } },
      account: { type: "choice", props: { label: "Does the consumer already have Snowflake?", options: [{ value: "new", label: "No, they need access" }, { value: "existing", label: "Yes, they have an account" }] }, bind: { value: S("account") }, on: change("account") },
      "own-data": { type: "checkbox", props: { label: "They need to load and combine their own data" }, bind: { checked: S("ownData") }, on: change("ownData", "checked") },
      "reset-choice": { type: "button", props: { label: "Reset the scenario", variant: "quiet", size: "sm" }, on: { click: [{ do: "set", path: "account", value: "new" }, { do: "set", path: "ownData", value: false }] } },
      recommendation: { type: "section", props: { eyebrow: "Your route", level: 3, tone: "accent", gap: 4 }, bind: {
        palette: { $if: [full, "violet", "mint"] },
        title: { $if: [S("ownData"), "Use a full consumer account", { $if: [eq("account", "existing"), "Use their existing account", "Explore a reader account"] }] },
        description: { $if: [S("ownData"), "A reader account cannot load their own data. A full account supports that workflow.", { $if: [eq("account", "existing"), "Share to their account. Check the region and sharing method before setup.", "A reader account offers access without requiring them to become a Snowflake customer. You take responsibility for its operation."] }] },
      } },
      "decision-source": { type: "rich-text", props: { nodes: [{ kind: "paragraph", runs: [{ text: "A starting recommendation based on account needs. Confirm the sharing method, region and current restrictions. " }, source(1, "reader"), source(2, "sharing")] }] } },
      usage: { type: "section", props: { eyebrow: "03 / The commitment", title: "What does more usage mean?", inset: 0, gap: 6 }, slots: { children: ["usage-note", "usage-split"] } },
      "usage-note": { type: "text", props: { text: "Illustrative warehouse model. Change the assumptions; this estimates credits, not a price or an invoice.", variant: "muted" } },
      "usage-split": { type: "split", props: { ratio: "equal", gap: 8 }, slots: { start: ["assumptions"], end: ["usage-result"] } },
      assumptions: { type: "stack", props: { gap: 6 }, slots: { children: ["hours", "days", "rate", "reset-usage"] } },
      hours: { type: "slider", props: { label: "Warehouse running hours / day", min: 0, max: 24, step: 1 }, bind: { value: S("hours") }, on: change("hours") },
      days: { type: "slider", props: { label: "Operating days / month", min: 0, max: 31, step: 1 }, bind: { value: S("days") }, on: change("days") },
      rate: { type: "slider", props: { label: "Assumed credits / running hour", min: .5, max: 16, step: .5 }, bind: { value: S("rate") }, on: change("rate") },
      "reset-usage": { type: "button", props: { label: "Reset the assumptions", variant: "quiet", size: "sm" }, on: { click: [{ do: "set", path: "hours", value: 2 }, { do: "set", path: "days", value: 22 }, { do: "set", path: "rate", value: 1 }] } },
      "usage-result": { type: "section", props: { palette: "amber", tone: "accent", gap: 6, level: 3, title: "A provider-funded workload" }, slots: { children: ["total", "bars", "formula", "zero", "monitor-note"] } },
      total: { type: "stat", props: { label: "Illustrative credits / month", format: "number" }, bind: { value: monthly } },
      bars: { type: "bar-chart", props: { label: "Monthly credits against an illustrative planning allowance", format: "number" }, bind: { items: [{ label: "This scenario", value: monthly }, { label: "Planning allowance", value: { $data: "allowance" } }] } },
      formula: { type: "text", props: { variant: "caption" }, bind: { text: { $concat: [S("hours"), " h × ", S("days"), " days × ", S("rate"), " credits/h. The 100-credit allowance is illustrative, not an enforced limit. Excludes billing minimums, other compute and storage charges."] } } },
      zero: { type: "text", props: { text: "No running time is included in this scenario. This does not mean the account has no other charges.", variant: "muted" }, visible: { $eq: [monthly, 0] } },
      "monitor-note": { type: "rich-text", props: { nodes: [{ kind: "paragraph", runs: [{ text: "Resource monitors can suspend warehouses at configured thresholds. They are not a hard invoice cap and do not control all serverless usage. " }, source(3, "monitor")] }] } },
      handoff: { type: "section", props: { eyebrow: "04 / Before access", title: "Make the handoff deliberate.", inset: 0, gap: 4 }, slots: { children: ["handoff-copy"] } },
      "handoff-copy": { type: "rich-text", props: { nodes: [{ kind: "list", ordered: true, items: ["Create and configure the reader account and its users.", "Set up a warehouse, shared database and appropriate roles.", "Set usage controls and agree who supports the consumer."] }, { kind: "paragraph", runs: [{ text: "Follow the account configuration guide for the required grants and setup order. " }, source(4, "configure")] }] } },
      sources: { type: "references", props: { title: "Read the source material", items: [
        { id: "reader", label: "Manage reader accounts", href: "https://docs.snowflake.com/en/user-guide/data-sharing-reader-create", detail: "Snowflake · ownership and restrictions" },
        { id: "sharing", label: "About Secure Data Sharing", href: "https://docs.snowflake.com/en/user-guide/data-sharing-intro", detail: "Snowflake · sharing methods" },
        { id: "monitor", label: "Working with resource monitors", href: "https://docs.snowflake.com/en/user-guide/resource-monitors", detail: "Snowflake · usage controls" },
        { id: "configure", label: "Configure a reader account", href: "https://docs.snowflake.com/en/user-guide/data-sharing-reader-config", detail: "Snowflake · setup guide" },
      ] } },
    },
  }];
}
