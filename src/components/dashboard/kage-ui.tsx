import { Archive, CircleCheck, CircleDashed, CircleX, Eye, Globe, Link2, Lock, ShieldCheck, TriangleAlert, Users, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

// Lifecycle states. Each pairs a soft ground with its own text colour AND an
// icon, so a state never rests on hue alone (review and published are both
// cool tints; the eye and the check tell them apart for a colour-blind reader).
const STATE: Record<string, { cls: string; icon: LucideIcon }> = {
  draft: { cls: "border-dashed border-input bg-transparent text-muted-foreground", icon: CircleDashed },
  review: { cls: "border-transparent bg-wire-soft text-wire", icon: Eye },
  published: { cls: "border-transparent bg-success-soft text-success", icon: CircleCheck },
  deprecated: { cls: "border-transparent bg-warning-soft text-warning", icon: TriangleAlert },
  archived: { cls: "border-transparent bg-muted text-muted-foreground", icon: Archive },
};

export function StateBadge({ state }: { state: string }) {
  const s = STATE[state] ?? STATE.draft;
  return (
    <Badge variant="secondary" className={cn("pl-1.5 capitalize", s.cls)}>
      <s.icon aria-hidden />
      {state}
    </Badge>
  );
}

// Who can open a Kage, in the Share control's words. This is what the Library
// shows instead of the lifecycle: archived is the one state worth a badge of its
// own, since an archived Kage is away rather than private.
const ACCESS: Record<string, { label: string; cls: string; icon: LucideIcon }> = {
  private: { label: "Private", cls: "border-dashed border-input bg-transparent text-muted-foreground", icon: Lock },
  workspace: { label: "Workspace", cls: "border-transparent bg-wire-soft text-wire", icon: Users },
  link: { label: "Link", cls: "border-transparent bg-success-soft text-success", icon: Link2 },
  public: { label: "Public", cls: "border-transparent bg-success-soft text-success", icon: Globe },
  archived: { label: "Archived", cls: "border-transparent bg-muted text-muted-foreground", icon: Archive },
};

export function AccessBadge({ state, visibility }: { state: string; visibility: string }) {
  const key = state === "archived" ? "archived" : state === "published" ? visibility : "private";
  const a = ACCESS[key] ?? ACCESS.private;
  return (
    <Badge variant="secondary" className={cn("pl-1.5", a.cls)}>
      <a.icon aria-hidden />
      {a.label}
    </Badge>
  );
}

// A system is identified by its OWN accent, taken from that system's tokens
// (core accent, ledger-accent, atelier-accent), never by a colour the chrome
// invents. The foreground flips in dark because the accents lighten there.
const SYS_CLASS: Record<string, string> = {
  core: "bg-sys-core text-sys-core-foreground",
  ledger: "bg-sys-ledger text-sys-ledger-foreground",
  atelier: "bg-sys-atelier text-sys-atelier-foreground",
};

export function SystemChip({ system, className }: { system: string; className?: string }) {
  const id = system.split("@")[0];
  return (
    <span className={cn("inline-flex items-center gap-1.5 font-mono text-[12.5px] leading-[18px] text-muted-foreground", className)}>
      <span className={cn("grid size-4 place-items-center rounded-sm text-[9px] font-semibold uppercase", SYS_CLASS[id] ?? "bg-muted text-muted-foreground")}>
        {id.slice(0, 2)}
      </span>
      {system}
    </span>
  );
}

/** What the visitor is trying to do on this Kage. Words only: it is a fact about
 *  the content, not a status, so it takes no colour of its own. */
export function ModeChip({ mode, className }: { mode?: string | null; className?: string }) {
  if (!mode) return null;
  return <span title={`Mode: ${mode}`} className={cn("rounded-sm border px-1.5 text-[11px] leading-[18px] text-muted-foreground", className)}>{mode}</span>;
}

// Validation always reads as icon + words. Warnings are their own tier: a Kage
// with 0 errors and 2 warnings is valid but not clean, and the list must say so.
export function ValidationStatus({ validation, short }: { validation: { ok: boolean; errors: number; warnings: number }; short?: boolean }) {
  const { errors, warnings } = validation;
  const tone = errors > 0 ? "text-destructive" : warnings > 0 ? "text-warning" : "text-success";
  const Icon = errors > 0 ? CircleX : warnings > 0 ? TriangleAlert : CircleCheck;
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
  const text = short
    ? errors > 0 ? plural(errors, "error") : warnings > 0 ? plural(warnings, "warning") : "valid"
    : `${plural(errors, "error")}, ${plural(warnings, "warning")}`;
  return (
    <span className={cn("inline-flex items-center gap-1.5", tone)}>
      <Icon aria-hidden className={short ? "size-3.5" : "size-4"} />
      <span className={short ? undefined : "text-foreground"}>{text}</span>
    </span>
  );
}

// The boundary between chrome and content. The bar is ours (system, ref,
// digest); everything under it is painted by the Kage's own design system, so
// nothing below the bar may use a chrome token and the frame adds no padding.
export function KageFrame({ system, kageRef, digest, children }: { system: string; kageRef: string; digest?: string; children: React.ReactNode }) {
  return (
    <Card className="gap-0 overflow-hidden p-0">
      <div className="flex h-9 items-center gap-3 border-b bg-muted px-3">
        <SystemChip system={system} />
        <span className="min-w-0 flex-1 truncate font-mono text-xs text-muted-foreground">{kageRef}</span>
        {digest && (
          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
            <ShieldCheck aria-hidden className="size-3.5" />
            {digest.slice(0, 19)}
          </span>
        )}
      </div>
      {children}
    </Card>
  );
}

export function relTime(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const s = Math.max(0, Math.round((Date.now() - then) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}

export interface KageCard {
  docKind?: "page" | "slides" | "design-system"; slideCount?: number;
  /** A design system's cover: paper, surface, ink and accent per theme, and the fonts it sets. */
  cover?: { light: string[]; dark: string[]; fonts: { body?: string; display?: string; mono?: string } };
  /** The design system this Kage is built on, as its version pinned it. */
  design?: { id: string; name: string };
  name: string; ref: string; uuid: string; repo: string; title: string; system: string; blocks: number;
  version: number; state: string; visibility: string; lastAuthor: string; createdAt: string;
  validation: { ok: boolean; errors: number; warnings: number };
  /** One-line summary and the characteristic block types (chart · table …). */
  description: string; kinds: string[];
  /** Declared in the Kage's brief; null when it has none. */
  mode?: string | null;
  /** Every project this Kage is in: its home `repo` unioned with its extra memberships. */
  projects?: string[];
  gallery?: boolean;
}

/** The shared fetch for the one operation set over REST — UI is an adapter client. A `?ws=` in the page's URL
 *  (the workspace switcher) is sent as X-Kages-Workspace; the server checks the membership on each request. */
export async function op<T = unknown>(name: string, params: Record<string, unknown> = {}): Promise<T> {
  const ws = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("ws") : null;
  const res = await fetch(`/api/${name}`, { method: "POST", headers: { "content-type": "application/json", ...(ws ? { "x-kages-workspace": ws } : {}) }, body: JSON.stringify(params) });
  const data = await res.json();
  if (!res.ok) throw new Error((data as { error?: { msg?: string } })?.error?.msg || res.statusText);
  return data as T;
}
