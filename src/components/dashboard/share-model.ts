// The Share control's whole decision table, kept pure so it is tested without a
// browser. A Kage has ONE audience the user picks; the store's lifecycle
// (draft/review/published/deprecated/archived) stays underneath as plumbing.
// Anything not published reads "Private" — the store's remembered visibility on
// a draft grants nobody anything, so showing it would lie about who can see.

export type Level = "private" | "workspace" | "link" | "public";

/** Ordered narrowest-first. Values ARE the store's Visibility enum; `hint` says who can open it. */
export const LEVELS: readonly { value: Level; label: string; hint: string }[] = [
  { value: "private", label: "Private", hint: "Only you and project editors" },
  { value: "workspace", label: "Workspace", hint: "Anyone in the workspace" },
  { value: "link", label: "Anyone with the link", hint: "View-only, no sign-in" },
  { value: "public", label: "Public", hint: "Anyone, and it can be listed in the gallery" },
];

export interface Step { op: string; params: Record<string, unknown> }

export const levelLabel = (level: Level): string => LEVELS.find((l) => l.value === level)?.label ?? level;

/** Only these levels make /k/<uuid> open for someone without workspace access, so only they get a link to copy. */
export const isLinkable = (level: Level): boolean => level === "link" || level === "public";

export function currentLevel(card: { state: string; visibility: string }): Level {
  if (card.state !== "published") return "private";
  return LEVELS.some((l) => l.value === card.visibility) ? (card.visibility as Level) : "private";
}

/** The existing operations that move a Kage to `target`. `blocked` means nothing
 *  was sent: an invalid head would only bounce off publish_kage's gate, so say
 *  why up front instead. Private on a published Kage is unpublish (it resets
 *  visibility too), never share_kage("private"), so "Private" means one thing. */
export function levelPlan(
  card: { name: string; state: string; visibility: string; validation: { ok: boolean; errors: number } },
  target: Level,
): { steps: Step[]; blocked?: string } {
  const from = currentLevel(card);
  if (from === target) return { steps: [] };
  const name = card.name;
  if (target === "private") return { steps: [{ op: "unpublish_kage", params: { name } }] };
  // The store lets publish lift a Kage straight out of the archive; sharing must
  // not double as un-archiving, so that stays an explicit Restore.
  if (card.state === "archived") return { steps: [], blocked: "Restore this Kage from the archive before sharing it." };
  if (from !== "private") return { steps: [{ op: "share_kage", params: { name, visibility: target } }] };
  if (!card.validation.ok) {
    const n = card.validation.errors;
    return { steps: [], blocked: `Fix ${n} validation error${n === 1 ? "" : "s"} before sharing.` };
  }
  return { steps: [{ op: "publish_kage", params: { name, visibility: target } }] };
}

/** The gallery is a listing, not an audience: the box only exists at Public, so
 *  ticking it can never widen visibility (publish_to_gallery on an already-public
 *  Kage re-shares at public, a no-op). `baseVersion` refuses a listing if the
 *  Kage changed under the reader. Returns null where the box is hidden. */
export function galleryPlan(card: { name: string; level: Level; version: number }, listed: boolean): Step | null {
  if (card.level !== "public") return null;
  return listed
    ? { op: "publish_to_gallery", params: { name: card.name, baseVersion: card.version } }
    : { op: "remove_from_gallery", params: { name: card.name } };
}
