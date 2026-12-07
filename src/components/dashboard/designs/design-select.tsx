"use client";

// The workspace's design systems as Settings lists them (list_designs, like any client), and the swatch it draws.
import { op } from "@/components/dashboard/kage-ui";
import { cn } from "@/lib/utils";

export interface DesignRow {
  id: string; name: string; description?: string; base: "core" | "ledger" | "atelier"; revision: number; default: boolean;
  swatch: { light: string[]; dark: string[] }; fonts: { body?: string; display?: string; mono?: string };
  /** The design system's Kage share id (its /k page); null for a design not yet migrated. */
  uuid?: string | null;
  /** Present for a design system (tokens, not only a palette). */
  system?: { tokens: number; themes: string[]; source?: string };
}
export interface DesignList { designs: DesignRow[]; default: string | null }

/** The workspace's designs, or none when this person may not read them. */
export async function loadDesigns(): Promise<DesignList> {
  try { const r = await op<DesignList>("list_designs"); return { designs: r.designs, default: r.default }; } catch { return { designs: [], default: null }; }
}

export function Swatch({ colors, className }: { colors: string[]; className?: string }) {
  return (
    <span aria-hidden className={cn("inline-flex h-5 overflow-hidden rounded border border-border", className)}>
      {colors.map((c, i) => <span key={i} className="w-4" style={{ background: c }} />)}
    </span>
  );
}
