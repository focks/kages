// What the Kages list shows for one Kage, derived from its head version. Persistence stores it on the Kage
// row at every save (kages.card), so the list reads cards and never a document. The stored card and the one
// computed here from a full record must agree field for field: list_kages answers from either, and the
// equivalence tests compare the two paths.

import type { VersionRecord } from "./types.ts";
import { coverOf, defOfDoc, isDesignSystemDoc, type DesignCover } from "../engine/design-system/kage.ts";
import { validateDesign } from "../engine/design.ts";

/** Block types that only arrange or carry prose. They are in nearly every Kage, so
 *  listing them tells a browsing user nothing about what this one is for. */
const STRUCTURAL = new Set(["page", "section", "stack", "grid", "split", "shell", "card", "divider", "composition", "text", "list", "rich-text", "code", "link", "image", "anchor"]);

/** The few most characteristic block types in a document, most frequent first,
 *  so a card can say "chart · table · form" without shipping the document. */
export function kindsOf(doc: { blocks: Record<string, { type: string }> }): string[] {
  const counts = new Map<string, number>();
  for (const b of Object.values(doc.blocks)) if (!STRUCTURAL.has(b.type)) counts.set(b.type, (counts.get(b.type) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 4).map(([t]) => t);
}

/** A one-line description for a card, written for someone deciding whether to open it: the document's
 *  own, else the description of the first section reached from the root (the hero, in reading order,
 *  not whichever section the map happens to list first), else the first line of prose. Plain text,
 *  bounded; the document is untrusted data. */
export function describeCard(doc: { description?: string; root?: string; blocks: Record<string, { type: string; props?: Record<string, unknown>; slots?: Record<string, string[]> }> }): string {
  const clean = (v: unknown) => (typeof v === "string" ? v.replace(/[#*_`>]+/g, "").replace(/\s+/g, " ").trim() : "");
  const own = clean(doc.description);
  if (own) return own.slice(0, 160);
  const order: string[] = [], seen = new Set<string>();
  const walk = (id: string) => { if (seen.has(id) || !doc.blocks[id]) return; seen.add(id); order.push(id); for (const kids of Object.values(doc.blocks[id].slots ?? {})) kids.forEach(walk); };
  if (doc.root) walk(doc.root);
  for (const id of Object.keys(doc.blocks)) if (!seen.has(id)) order.push(id); // blocks not reachable from the root still count
  const blocks = order.map((id) => doc.blocks[id]);
  const fromSection = blocks.find((b) => b.type === "section" && clean(b.props?.description));
  if (fromSection) return clean(fromSection.props!.description).slice(0, 160);
  const prose = blocks.find((b) => (b.type === "text" || b.type === "markdown") && clean(b.props?.text).length > 20);
  return prose ? clean(prose.props!.text).slice(0, 160) : "";
}

/** The document-derived part of a card. */
export interface KageCard {
  title: string; docKind: string; slideCount: number; blocks: number; description: string; kinds: string[]; mode: string | null;
  /** A design system's cover (its colours and fonts, no README). */
  cover?: DesignCover;
  /** The design system a Kage is dressed in, as its version pinned it. */
  design?: { id: string; name: string };
}

/** A design-system Kage's card extras: its cover and its own description. */
function designCardOf(doc: VersionRecord["doc"]): Partial<KageCard> {
  const checked = validateDesign(defOfDoc(doc));
  if (!checked.ok) return {};
  return { cover: coverOf(checked.design), description: (checked.design.description ?? "").slice(0, 160) };
}

export function kageCard(doc: VersionRecord["doc"]): KageCard {
  const pinned = doc.resolved?.design;
  return {
    title: doc.title, docKind: doc.kind ?? "page",
    slideCount: doc.kind === "slides" ? doc.blocks[doc.root]?.slots?.children?.length ?? 0 : 0,
    blocks: Object.keys(doc.blocks).length, description: describeCard(doc), kinds: kindsOf(doc), mode: doc.brief?.mode ?? null,
    ...(pinned && typeof pinned.id === "string" ? { design: { id: pinned.id, name: String(pinned.name ?? pinned.id).slice(0, 60) } } : {}),
    ...(isDesignSystemDoc(doc) ? designCardOf(doc) : {}),
  };
}

/** A head as the list store holds it: the fields access checks and the list read (ref, state, visibility,
 *  uuid, author, validation, system), the card, and no document. Only a read-only list store holds these. */
export type CardRecord = Pick<VersionRecord, "ref" | "name" | "uuid" | "v" | "state" | "visibility" | "createdAt" | "validation"> & {
  author: { principal: string }; resolved: { system: string }; card: KageCard;
};

export function cardRecord(head: VersionRecord): CardRecord {
  return {
    ref: head.ref, name: head.name, uuid: head.uuid, v: head.v, state: head.state, visibility: head.visibility,
    createdAt: head.createdAt, validation: head.validation, author: { principal: head.author.principal },
    resolved: { system: head.resolved.system }, card: kageCard(head.doc),
  };
}

/** The card of a head the store holds: stored on a list store's record, else computed from the document. */
export function cardOf(record: VersionRecord): KageCard {
  return (record as VersionRecord & { card?: KageCard }).card ?? kageCard(record.doc);
}
