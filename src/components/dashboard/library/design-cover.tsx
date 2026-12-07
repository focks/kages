// A design system's cover on its card: flat blocks of its own colours (its brand colours, then its dark page
// colours) and its name, as Claude Artifacts shows a Design System with a generated cover. Colours come from the
// card, which the store computed from validated tokens (hex only), so nothing author-written reaches a style.
import type { KageCard } from "@/components/dashboard/kage-ui";

const HEX = /^#[0-9a-f]{6}$/i;
const safe = (c: string) => (HEX.test(c) ? c : "transparent");

export function DesignCover({ title, cover }: { title: string; cover: NonNullable<KageCard["cover"]> }) {
  // The name sits on the design's own dark page ground in its dark ink: a pair the design itself declares, so it
  // reads whatever the brand colours above it are.
  const [paper, , ink] = cover.dark;
  return (
    <div aria-hidden className="relative flex aspect-[3/2] flex-col overflow-hidden rounded-md border">
      <div className="flex flex-1">{cover.light.map((c, i) => <span key={"l" + i} className="min-w-0 flex-1" style={{ background: safe(c) }} />)}</div>
      <div className="flex h-1/4">{cover.dark.map((c, i) => <span key={"d" + i} className="min-w-0 flex-1" style={{ background: safe(c) }} />)}</div>
      <div className="absolute inset-x-0 bottom-1/4 truncate px-3 py-2 font-display text-lg font-[650] tracking-[-0.01em]" style={{ background: safe(paper), color: safe(ink) }}>{title}</div>
    </div>
  );
}
