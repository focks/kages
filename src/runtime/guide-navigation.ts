// Only the declared root guide may claim the host URL fragment. Embedded cards
// never opt in; a frame message cannot navigate a URL or invent a route.
import type { KageDoc } from "../engine/types.ts";

/** Return bounded, unique chapter slugs for a root guide with static navigation. */
export function guideRoutes(doc: KageDoc): string[] {
  const root = doc.blocks[doc.root];
  if (doc.kind === "slides" && root && /^(?:[a-z][a-z0-9-]*\/)?slides(?:@[0-9.]+)?$/.test(root.type)) return (root.slots?.children ?? []).slice(0, 60).map((_, i) => String(i + 1));
  if (!root || !/^(?:[a-z][a-z0-9-]*\/)?guide(?:@[0-9.]+)?$/.test(root.type)) return [];
  const chapters = root.props?.chapters;
  if (!Array.isArray(chapters)) return [];
  return [...new Set(chapters.flatMap(c => c && typeof c === "object" && "id" in c && typeof c.id === "string" && /^[a-z][a-z0-9-]{0,47}$/.test(c.id) ? [c.id] : []))].slice(0, 40);
}

/** Empty fragment means the first chapter; unknown/anchor fragments leave state alone. */
export function chapterFromHash(hash: string, routes: string[]): string | undefined {
  if (!hash || hash === "#") return routes[0];
  const slug = hash.slice(1).split("~")[0];
  if (!slug) return routes[0];
  return routes.includes(slug) ? slug : undefined;
}

/** Stored comment anchors belong to one slide; runtime repeat/composition ids
 * are deliberately excluded because comments already climb to a stored ancestor. */
export function slideForBlock(doc: KageDoc, target: string): number | undefined {
  if (doc.kind !== 'slides' || !Object.hasOwn(doc.blocks, target)) return undefined;
  const ids = doc.blocks[doc.root]?.slots?.children ?? [];
  for (let index = 0; index < ids.length; index++) {
    const seen = new Set<string>(), queue = [ids[index]];
    while (queue.length && seen.size <= 2400) {
      const id = queue.pop()!; if (seen.has(id) || !Object.hasOwn(doc.blocks, id)) continue;
      if (id === target) return index; seen.add(id);
      for (const children of Object.values(doc.blocks[id].slots ?? {})) queue.push(...children);
    }
  }
  return undefined;
}
