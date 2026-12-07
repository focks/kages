"use client";

// One Kage on the home page: its thumbnail, title, when it last changed and who
// can open it. Nothing else is on the face of the card; every other action sits
// in the one "⋯" menu. The title is a real button whose ::after stretches over
// the whole card (one big target, one tab stop); the menu trigger sits above it
// as its own button. A card is never a div with onClick.

import { Eye, MoreHorizontal, Palette, PanelRightOpen, Share2, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { AccessBadge, relTime, type KageCard } from "@/components/dashboard/kage-ui";
import { KageThumbnail } from "./kage-thumbnail";
import { DesignCover } from "./design-cover";

interface TileProps {
  card: KageCard;
  selected: boolean;
  pinned: boolean;
  onOpen: (name: string) => void;
  onPin: (name: string) => void;
  onPreview: (card: KageCard) => void;
  /** The card's one entry point to sharing; what that opens belongs to the Share control. */
  onShare: (card: KageCard) => void;
  /** The share id of the design system this Kage is built on, when the caller can open it. */
  designUuid?: string;
}

const ring = "has-[[data-open]:focus-visible]:border-ring has-[[data-open]:focus-visible]:ring-3 has-[[data-open]:focus-visible]:ring-ring/50";

export function KageTile({ card, selected, pinned, onOpen, onPin, onPreview, onShare, designUuid }: TileProps) {
  const isDesign = card.docKind === "design-system";
  return (
    <article data-kage-card={card.name} className={cn("group relative flex flex-col gap-3 rounded-xl border bg-card p-3 transition-colors hover:bg-accent", ring, selected && "border-primary bg-primary-soft hover:bg-primary-soft")}>
      {/* A design system has no blocks to render: its card is its cover, generated from its tokens. */}
      {isDesign && card.cover ? <DesignCover title={card.title} cover={card.cover} /> : <KageThumbnail key={card.uuid + ":" + card.version} uuid={card.uuid} version={card.version} />}
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="font-medium leading-snug">
            <button type="button" data-open className="line-clamp-2 text-left outline-none after:absolute after:inset-0 after:content-['']" onClick={() => onOpen(card.name)}>
              {pinned && <Star aria-label="Pinned" className="mr-1 inline size-3.5 -translate-y-px fill-primary text-primary" />}{card.title}
            </button>
          </h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <AccessBadge state={card.state} visibility={card.visibility} />
            {isDesign && <span className="rounded-sm bg-muted px-1.5 font-mono text-[11px] leading-[18px]">Design system</span>}
            <span>Updated {relTime(card.createdAt)}</span>
            {/* Which design system this Kage is built on; a link above the card's stretched button when it can be opened. */}
            {card.design && (designUuid
              ? <a href={`/k/${designUuid}`} className="relative z-10 inline-flex items-center gap-1 underline-offset-2 hover:text-foreground hover:underline"><Palette aria-hidden className="size-3" />{card.design.name}</a>
              : <span className="inline-flex items-center gap-1"><Palette aria-hidden className="size-3" />{card.design.name}</span>)}
          </div>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button size="icon-sm" variant="ghost" aria-label={`More actions for ${card.title}`} className="relative z-10 -mr-1 shrink-0" />}>
            <MoreHorizontal />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onOpen(card.name)}><PanelRightOpen /> Open details</DropdownMenuItem>
            <DropdownMenuItem onClick={() => onPreview(card)}><Eye /> Open in new tab</DropdownMenuItem>
            <DropdownMenuItem onClick={() => onShare(card)}><Share2 /> Share</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => onPin(card.name)}><Star /> {pinned ? "Unpin" : "Pin"}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </article>
  );
}
