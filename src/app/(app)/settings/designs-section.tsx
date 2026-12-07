"use client";

// Design systems, as a read-only section of Settings. A design system is a Kage (listed on /kages with the rest,
// opened at /k/<uuid>), made and updated by agents (import_design), never here; this only lists them and says
// which one new Kages start in, linking each to its page. Each Kage version pins what its design looked like
// then, so a new version of a design system never restyles a published Kage in place (workspace-designs skill).
import { useEffect, useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Swatch, loadDesigns, type DesignList } from "@/components/dashboard/designs/design-select";

export function DesignsSection() {
  const [list, setList] = useState<DesignList | null>(null);
  useEffect(() => { void loadDesigns().then(setList); }, []);

  return (
    <section id="designs" aria-labelledby="designs-title" className="scroll-mt-20 space-y-4">
      <div>
        <h2 id="designs-title" className="font-display text-base font-[650]">Design systems</h2>
        <p className="text-sm text-muted-foreground">Colours, type and brand rules your Kages are built on. Agents import and update them; open one to see it, share it or make it the default.</p>
      </div>

      {list === null && <div className="grid gap-3 sm:grid-cols-2">{[0, 1].map((i) => <Skeleton key={i} className="h-28" />)}</div>}
      {list && list.designs.length === 0 && (
        <Card className="p-5 text-sm text-muted-foreground">
          No design systems yet, so every Kage uses its system&apos;s own look. Ask your agent to import one, e.g. <code className="font-mono">kages designs import ./design_system</code>.
        </Card>
      )}
      {list && list.designs.length > 0 && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {list.designs.map((d) => (
            <Card key={d.id} className="relative h-full space-y-3 p-4 transition-colors hover:bg-accent">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  {/* The whole card opens the design system's page; the stretched link keeps one tab stop per card. */}
                  <Link href={d.uuid ? `/k/${d.uuid}` : `/designs/${encodeURIComponent(d.id)}`} className="block truncate font-medium outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-3 focus-visible:after:ring-ring/50">{d.name}</Link>
                  <div className="truncate font-mono text-xs text-muted-foreground">{d.id} · {d.base}{d.system ? ` · ${d.system.tokens} tokens` : ""}</div>
                </div>
                {d.default && <Badge variant="secondary">Default</Badge>}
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
    </section>
  );
}
