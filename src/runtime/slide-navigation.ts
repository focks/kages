// Slides share the host's existing opt-in fragment navigation. ~view is still
// shareable-state JSON; mode has its own ordered marker to avoid corrupting it.
import type { KageDoc } from '../engine/types.ts';
export interface SlideLocation { chapter: string; mode: 'normal' | 'present' | 'presenter' }
/** Invalid/duplicate/reordered markers apply no overrides, including shared state. */
export function slideLocation(doc: KageDoc, hash: string): SlideLocation | undefined {
  if (doc.kind !== 'slides') return undefined;
  const root = doc.blocks[doc.root];
  if (!root || !/^(?:[a-z][a-z0-9-]*\/)?slides(?:@[0-9.]+)?$/.test(root.type)) return undefined;
  const count = Math.min(60, root.slots?.children?.length ?? 0);
  if (!hash || hash === '#') return count ? { chapter: '1', mode: 'normal' } : undefined;
  if (hash.length > 4500) return undefined;
  const match = /^#([1-9][0-9]?)(?:~mode=(normal|present|presenter))?(?:~view=([^~]*))?$/.exec(hash);
  if (!match || Number(match[1]) > count) return undefined;
  if (match[3]) { try { const v = JSON.parse(decodeURIComponent(match[3])); if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined; } catch { return undefined; } }
  return { chapter: match[1], mode: (match[2] || 'normal') as SlideLocation['mode'] };
}
/** Canonical order is route, mode, shared-state JSON. Inputs must already be bounded. */
export function slideHash(route: string, mode: SlideLocation['mode'], oldHash = ''): string {
  const view = oldHash.includes('~view=') ? '~view=' + oldHash.split('~view=')[1] : '';
  return '#' + route + (mode === 'normal' ? '' : '~mode=' + mode) + view;
}
