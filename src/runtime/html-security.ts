// A published version pins its design-system build, and the html sanitizer
// lives in that build, so fixing the sanitizer cannot change what an old
// version runs. This host-side list (always the current deploy, never pinned)
// names the bundle.js builds whose html sanitizer has a known flaw. A document
// pinned to one of them that has an html block is refused on every surface;
// its pinned assets are never silently swapped, and an editor upgrades it with
// migrate_kage {apply:true}, which writes a new version on the current build.
// Rolling the app back to a deploy before an entry was added lifts that
// refusal: an operator decision, recorded in the CHANGELOG entry that adds it.
import { htmlBlocks } from "../engine/html.js";
import type { KageDoc } from "../engine/types.ts";

export interface AffectedBuild {
  /** The pinned bundle.js integrity, e.g. "sha384-…". */
  integrity: string;
  /** The first build with the fix. */
  fixedIn: string;
  /** The CHANGELOG entry describing the flaw. */
  changelog: string;
}

/** Empty until a flaw is found. Mutable only so tests can stand a fixture
 * build in for "a previous sanitizer"; production code never writes it. */
export const HTML_AFFECTED_BUNDLES: AffectedBuild[] = [];

export const HTML_AFFECTED_MESSAGE = "This version was saved with an html renderer that has a known security flaw, so it is not shown. An editor can upgrade it: `kages migrate <name> --apply`, or migrate_kage with apply: true, saves a new version on the current renderer.";

/** The pinned bundle.js integrity, if the document has one. */
export function pinnedBundle(doc: Partial<KageDoc> | undefined): string | undefined {
  const value = doc?.resolved?.assets?.integrity?.["bundle.js"];
  return typeof value === "string" ? value : undefined;
}

/** True when the document's pinned build is on the list and it has an html
 * block, top level or inside a composition definition. */
export function htmlAffected(doc: Partial<KageDoc> | undefined): boolean {
  const pinned = pinnedBundle(doc);
  return !!pinned && HTML_AFFECTED_BUNDLES.some((b) => b.integrity === pinned) && htmlBlocks(doc).length > 0;
}
