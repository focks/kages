"use client";

// Designs, as a section of Settings: the colour, type and corner definitions a
// workspace's Kages can wear. An agent picks one when it creates a Kage, and it
// can be changed later from the Kage's details; each version pins what the design
// looked like at that moment, so editing a design here never restyles a published
// version in place (see the workspace-designs skill).
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { DesignEditor, type EditorTarget } from "@/components/dashboard/designs/design-editor";
import { Swatch, loadDesigns, type DesignList } from "@/components/dashboard/designs/design-select";

export function DesignsSection() {
  const [list, setList] = useState<DesignList | null>(null);
  const [target, setTarget] = useState<EditorTarget | null>(null);
  const [open, setOpen] = useState(false);
  const refresh = useCallback(async () => setList(await loadDesigns()), []);
  useEffect(() => { void refresh(); }, [refresh]);
  const edit = (id: string | null) => { setTarget({ id }); setOpen(true); };

  return (
    <section id="designs" aria-labelledby="designs-title" className="scroll-mt-20 space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="designs-title" className="font-display text-base font-[650]">Designs</h2>
          <p className="text-sm text-muted-foreground">Colours, type and corners your Kages can wear. Change a Kage&apos;s design from its details.</p>
        </div>
        <Button size="sm" variant="outline" onClick={() => edit(null)}><Plus /> New design</Button>
      </div>

      {list === null && <div className="grid gap-3 sm:grid-cols-2">{[0, 1].map((i) => <Skeleton key={i} className="h-28" />)}</div>}
      {list && list.designs.length === 0 && (
        <Card className="p-5 text-sm text-muted-foreground">
          No designs yet, so every Kage uses its system&apos;s own look. Create one to give your workspace its own palette and type.
        </Card>
      )}
      {list && list.designs.length > 0 && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {list.designs.map((d) => (
            <Card key={d.id} className="relative h-full space-y-3 p-4 transition-colors hover:bg-accent">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  {/* The whole card opens the design's page; the stretched link keeps one tab stop per card. */}
                  <Link href={`/designs/${encodeURIComponent(d.id)}`} className="block truncate font-medium outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-3 focus-visible:after:ring-ring/50">{d.name}</Link>
                  <div className="truncate font-mono text-xs text-muted-foreground">{d.id} · {d.base}{d.system ? ` · ${d.system.tokens} tokens` : ""}</div>
                </div>
                <div className="relative z-10 flex items-center gap-2">
                  {d.default && <Badge variant="secondary">Default</Badge>}
                  <Button size="icon-sm" variant="ghost" aria-label={`Edit ${d.name}`} onClick={() => edit(d.id)}><Pencil /></Button>
                </div>
              </div>
              {d.description && <p className="line-clamp-2 text-sm text-muted-foreground">{d.description}</p>}
              <div className="flex min-w-0 items-center gap-3">
                <Swatch colors={d.swatch.light} /><Swatch colors={d.swatch.dark} />
                <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">{[d.fonts.display, d.fonts.body, d.fonts.mono].filter(Boolean).join(" · ") || "System type"}</span>
              </div>
            </Card>
          ))}
        </div>
      )}
      <DesignEditor open={open} onOpenChange={setOpen} target={target} onSaved={() => void refresh()} />
    </section>
  );
}
