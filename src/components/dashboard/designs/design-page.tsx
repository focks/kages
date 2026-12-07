"use client";

// A design system's own page, at its Kage's one link (/k/<uuid>): overview, brand book, colours, type, scales,
// components and source, like a Design System Artifact in Claude Artifacts. It renders from the design-system
// Kage's document alone (the engine validates and resolves it here), so it shows exactly what the store
// validated, to anyone the link lets in. There is no editor: agents create and update design systems
// (import_design, patch_kage); the only control is "Make default", for workspace admins. The pure parts are in
// design-page-model.ts. Kages shown here (the brand book and the component specimens) render in the sandboxed
// frame with the design's snapshot, so they look exactly as a Kage in this design will.
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { op } from "@/components/dashboard/kage-ui";
import { KageRenderer } from "@/runtime/KageRenderer";
import { FONTS, googleFontsUrl, resolveDesign, validateDesign, type DesignDef, type DesignSnapshot } from "@/engine/design";
import { defOfDoc } from "@/engine/design-system/kage";
import { contrastReport } from "@/engine/design-system/report";
import { leadFamily } from "@/engine/design-system/system";
import { allTokens } from "@/engine/design-system/tokens";
import type { KageDoc } from "@/engine/types";
import { brandBookDoc, colourRows, componentsDoc, coverOf, scaleRows, typeRows } from "./design-page-model";

interface Loaded { def: DesignDef; snapshot: DesignSnapshot }
type PairRow = ReturnType<typeof contrastReport>[number];

const TABS = [["overview", "Overview"], ["book", "Brand book"], ["colours", "Colours"], ["type", "Type"], ["scales", "Spacing and radius"], ["components", "Components"], ["source", "Source and history"]] as const;
const overline = "font-mono text-[11px] leading-[14px] font-medium uppercase tracking-[0.06em] text-muted-foreground";

/** The design a design-system document describes, validated as the store validated it; null if it fails. */
export function loadDesign(doc: KageDoc): Loaded | null {
  const checked = validateDesign(defOfDoc(doc));
  return checked.ok ? { def: checked.design, snapshot: resolveDesign(checked.design) } : null;
}

export function DesignPage({ doc, uuid }: { doc: KageDoc; uuid: string }) {
  const d = useMemo(() => loadDesign(doc), [doc]);
  const pairs = useMemo(() => (d ? contrastReport(d.def) : []), [d]);
  // The open tab lives in the URL (?tab=colours), so a tab is a link and Back returns to the previous one.
  const router = useRouter(), search = useSearchParams();
  const tab = TABS.some(([v]) => v === search.get("tab")) ? search.get("tab")! : "overview";
  const setTab = (v: string) => router.push(v === "overview" ? `?` : `?tab=${v}`, { scroll: false });

  if (!d) return <main className="mx-auto w-full max-w-5xl p-6"><Card className="p-5 text-sm">This design system does not validate, so it cannot be shown.</Card></main>;
  const failing = pairs.filter((p) => !p.ok);
  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 p-4 sm:p-6">
      <BackLink />
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <h1 className="font-display text-[22px] leading-7 font-[650] tracking-[-0.01em]">{d.def.name}</h1>
          <p className="flex flex-wrap items-center gap-2 font-mono text-xs text-muted-foreground">
            <Badge variant="secondary">Design system</Badge><span>{doc.id}</span><span>· base {d.def.base}</span>
          </p>
          {d.def.description && <p className="text-sm text-muted-foreground">{d.def.description}</p>}
        </div>
        <DefaultAction id={doc.id} uuid={uuid} />
      </header>

      <Tabs value={tab} onValueChange={(v) => setTab(String(v))}>
        <TabsList variant="line" className="w-full justify-start gap-4 overflow-x-auto border-b">
          {TABS.map(([v, l]) => (
            <TabsTrigger key={v} value={v} className="flex-none">{l}</TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="overview" className="mt-4"><Overview d={d} failing={failing.length} /></TabsContent>
        <TabsContent value="book" className="mt-4"><BrandBook d={d} /></TabsContent>
        <TabsContent value="colours" className="mt-4"><Colours def={d.def} failing={failing} /></TabsContent>
        <TabsContent value="type" className="mt-4"><TypeTab def={d.def} /></TabsContent>
        <TabsContent value="scales" className="mt-4"><Scales def={d.def} /></TabsContent>
        <TabsContent value="components" className="mt-4"><Components d={d} /></TabsContent>
        <TabsContent value="source" className="mt-4"><Source d={d} name={doc.id} /></TabsContent>
      </Tabs>
    </main>
  );
}

/** "Make default": the one control the app has for design systems, shown only to a workspace admin
 *  (get_setup canSetDefaultDesign) whose workspace holds this design system. Others see the default badge only.
 *  The store still decides (admins only); a refusal comes back as a toast. */
function DefaultAction({ id, uuid }: { id: string; uuid: string }) {
  const [state, setState] = useState<{ mine: boolean; isDefault: boolean; admin: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    op<{ ready: boolean; canSetDefaultDesign?: boolean; designSystems?: Array<{ uuid: string | null; default: boolean }> }>("get_setup")
      .then((s) => { const own = s.ready ? s.designSystems?.find((x) => x.uuid === uuid) : undefined; if (live) setState({ mine: !!own, isDefault: !!own?.default, admin: !!s.canSetDefaultDesign }); })
      .catch(() => live && setState(null));
    return () => { live = false; };
  }, [uuid]);
  if (!state?.mine) return null;
  if (state.isDefault) return <Badge variant="secondary"><Star /> Workspace default</Badge>;
  if (!state.admin) return null;
  async function makeDefault() {
    setBusy(true);
    try {
      const r = await op<{ published?: boolean }>("set_default_design", { id });
      setState({ mine: true, isDefault: true, admin: true });
      toast.success(r.published ? "Now the workspace default, and shared with the workspace" : "Now the workspace default");
    } catch (e) { toast.error(String((e as Error).message)); } finally { setBusy(false); }
  }
  return <Button size="sm" variant="outline" disabled={busy} onClick={() => void makeDefault()}><Star /> Make default</Button>;
}

function BackLink() {
  return <Link href="/kages?kind=design-system" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Design systems</Link>;
}

function Overview({ d, failing }: { d: Loaded; failing: number }) {
  const cover = useMemo(() => coverOf(d.def, d.snapshot), [d]);
  const t = d.def.tokens;
  const facts: Array<[string, string]> = [
    ["Tokens", t ? String(allTokens(t).length) : "palette only"],
    ["Themes", t ? t.color.themes.map((x) => x.name).join(", ") : "Light, Dark"],
    ["Roles mapped", String(Object.keys(d.def.roles ?? {}).length)],
    ["Contrast", failing ? `${failing} failing pair${failing === 1 ? "" : "s"}` : "every pair passes"],
  ];
  return (
    <div className="space-y-4">
      {/* The cover: flat blocks of the design's own colours and its name in its display role. No gradients. */}
      <Card className="gap-0 overflow-hidden p-0" aria-label={`${cover.name} cover`}>
        <div className="flex h-16 sm:h-28">
          {cover.blocks.map((b) => <div key={b.label + b.color} className="min-w-0 flex-1" style={{ background: b.color }} title={b.label} />)}
        </div>
        <div className="p-5" style={{ background: d.snapshot.light.paper, color: d.snapshot.light.ink }}>
          <div className="font-display text-3xl font-[650] tracking-[-0.01em]">{cover.name}</div>
          <div className="mt-1 font-mono text-xs" style={{ color: d.snapshot.light["ink-muted"] }}>{cover.blocks.map((b) => b.label).join(" · ")}</div>
        </div>
      </Card>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {facts.map(([k, v]) => <Card key={k} className="gap-1 p-4"><dt className={overline}>{k}</dt><dd className="text-sm">{v}</dd></Card>)}
      </dl>
      {!d.def.readme && <Card className="p-4 text-sm text-muted-foreground">No brand book yet. Import one with <code className="font-mono">kages designs import &lt;folder&gt;</code> so agents read usage rules, not just colours.</Card>}
    </div>
  );
}

function BrandBook({ d }: { d: Loaded }) {
  if (!d.def.readme && !d.def.sections?.length) return <Card className="p-5 text-sm text-muted-foreground">This design has no brand book. Agents building in it are told to use only its tokens and never invent a palette.</Card>;
  const doc = brandBookDoc(d.def.base, d.def.readme ?? "", d.def.sections ?? []);
  // The brand book follows the app's theme, so a reader in dark mode reads it in the design's dark theme.
  const dark = typeof document !== "undefined" && document.documentElement.classList.contains("dark");
  return <Card className="gap-0 overflow-hidden p-0"><KageRenderer doc={doc} design={d.snapshot} dark={dark} /></Card>;
}

function Colours({ def, failing }: { def: DesignDef; failing: PairRow[] }) {
  const themes = useMemo(() => colourRows(def), [def]);
  return (
    <div className="space-y-6">
      {themes.map((th) => (
        <section key={th.theme} className="space-y-2" aria-label={`${th.name} colours`}>
          <h2 className={overline}>{th.name}</h2>
          <Card className="gap-0 divide-y p-0">
            {th.tokens.map((t) => (
              <div key={t.name} className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-start gap-3 p-3 sm:grid-cols-[2.5rem_14rem_minmax(0,1fr)_4.5rem]">
                <span aria-hidden className="size-10 rounded-md border border-border" style={{ background: t.hex }} />
                <div className="min-w-0"><div className="truncate font-mono text-[12.5px]">{t.name}</div><div className="font-mono text-xs text-muted-foreground">{t.css}</div></div>
                <p className="col-span-2 text-sm text-muted-foreground sm:col-span-1">{t.usage ?? "No usage note."}</p>
                <span className="col-span-2 font-mono text-xs text-muted-foreground tabular-nums sm:col-span-1 sm:text-right" title={`against the ${th.name} page ground ${th.paper}`}>{t.onPaper}:1</span>
              </div>
            ))}
          </Card>
        </section>
      ))}
      <section className="space-y-2" aria-label="Contrast">
        <h2 className={overline}>Contrast</h2>
        {failing.length === 0 ? <Card className="p-4 text-sm">Every checked pair passes in every theme.</Card> : (
          <Card className="gap-0 divide-y p-0">
            {failing.map((r) => (
              <div key={r.theme + r.text + r.on} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 p-3 text-sm">
                <span className="font-mono text-[12.5px]">{r.theme}</span>
                <span className="font-mono text-[12.5px]">{r.text} on {r.on}</span>
                <span className="font-mono text-xs text-destructive tabular-nums">{r.ratio}:1, needs {r.min}:1</span>
                <span className="text-xs text-muted-foreground">{r.source === "kages" ? "Kages pair" : "from a usage note"}: {r.role}</span>
              </div>
            ))}
          </Card>
        )}
      </section>
    </div>
  );
}

function TypeTab({ def }: { def: DesignDef }) {
  const rows = useMemo(() => typeRows(def), [def]);
  // Google Fonts is the only font origin a Kage may load, so the specimens load the same fonts it would.
  const fonts = Object.values(def.tokens?.type.families ?? {}).map((s) => leadFamily(s)).filter((n): n is string => !!n);
  const url = googleFontsUrl({}, fonts.filter((n) => FONT_NAMES.has(n)));
  if (!rows.length) return <Card className="p-5 text-sm text-muted-foreground">No type styles: Kages in this design use the {def.base} system&apos;s type{def.fonts && Object.keys(def.fonts).length ? ` with ${Object.values(def.fonts).join(", ")}` : ""}.</Card>;
  return (
    <div className="space-y-2">
      {url && <link rel="stylesheet" href={url} precedence="default" />}
      {Object.entries(def.tokens?.type.families ?? {}).length > 0 && (
        <Card className="gap-1 p-4">{Object.entries(def.tokens!.type.families).map(([k, v]) => <div key={k} className="text-sm"><span className="font-mono text-[12.5px]">{k}</span> <span className="text-muted-foreground">{v}</span></div>)}</Card>
      )}
      <Card className="gap-0 divide-y p-0">
        {rows.map((r) => (
          <div key={r.name} className="space-y-1 p-4">
            <div className="flex flex-wrap items-baseline gap-x-3 font-mono text-xs text-muted-foreground"><span className="text-[12.5px] text-foreground">{r.name}</span><span>{r.group} · {r.family}</span><span>{r.metrics}</span></div>
            <div className="break-words" style={r.style}>{r.sample}</div>
            {r.usage && <p className="text-sm text-muted-foreground">{r.usage}</p>}
          </div>
        ))}
      </Card>
    </div>
  );
}
const FONT_NAMES = new Set(FONTS.map((f) => f.name));

function Scales({ def }: { def: DesignDef }) {
  const s = useMemo(() => scaleRows(def), [def]);
  if (!s.spacing.length && !s.radius.length) return <Card className="p-5 text-sm text-muted-foreground">No spacing or radius tokens: Kages keep the {def.base} system&apos;s scale{def.radius ? " with this design's corner radii" : ""}.</Card>;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="space-y-2" aria-label="Spacing"><h2 className={overline}>Spacing</h2>
        <Card className="gap-0 divide-y p-0">{s.spacing.map((r) => (
          <div key={r.name} className="grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-3 p-3">
            <div className="font-mono text-[12.5px]">{r.name}<div className="text-xs text-muted-foreground">{r.value}</div></div>
            <div className="min-w-0 space-y-1"><div aria-hidden className="h-3 rounded-sm bg-primary-soft" style={{ width: Math.min(r.px ?? 0, 320) }} />{r.usage && <p className="text-xs text-muted-foreground">{r.usage}</p>}</div>
          </div>))}</Card>
      </section>
      <section className="space-y-2" aria-label="Radius"><h2 className={overline}>Radius</h2>
        <Card className="gap-0 divide-y p-0">{s.radius.map((r) => (
          <div key={r.name} className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-3 p-3">
            <div aria-hidden className="size-12 border border-input bg-muted" style={{ borderRadius: Math.min(r.px ?? 0, 24) }} />
            <div className="min-w-0"><div className="font-mono text-[12.5px]">{r.name} <span className="text-muted-foreground">{r.value}</span></div>{r.usage && <p className="text-xs text-muted-foreground">{r.usage}</p>}</div>
          </div>))}</Card>
        {s.shadow.length > 0 && <Card className="gap-1 p-4">{s.shadow.map((x) => <div key={x.name} className="text-sm"><span className="font-mono text-[12.5px]">{x.name}</span> <span className="text-muted-foreground">{x.usage}</span></div>)}</Card>}
      </section>
    </div>
  );
}

function Components({ d }: { d: Loaded }) {
  const doc = useMemo(() => componentsDoc(d.def.base), [d.def.base]);
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      {([["light", false], ["dark", true]] as const).map(([label, dark]) => (
        <section key={label} className="min-w-0 space-y-2" aria-label={`Components, ${label}`}>
          <h2 className={overline}>{label}</h2>
          <Card className="gap-0 overflow-hidden p-0"><KageRenderer doc={doc} design={d.snapshot} dark={dark} /></Card>
        </section>
      ))}
    </div>
  );
}

function Source({ d, name }: { d: Loaded; name: string }) {
  const meta = d.def.tokens?.meta as Record<string, unknown> | undefined;
  const row = (k: string, v: React.ReactNode) => <div className="grid grid-cols-[8rem_minmax(0,1fr)] gap-3 p-3 text-sm"><dt className={overline}>{k}</dt><dd className="min-w-0 break-words">{v}</dd></div>;
  return (
    <div className="space-y-4">
      <Card className="gap-0 divide-y p-0"><dl className="divide-y">
        {row("Source", meta?.source ? <span className="font-mono text-[12.5px]">{String(meta.source)}{meta.repo ? ` · ${String(meta.repo)}` : ""}{meta.ref ? ` · ${String(meta.ref)}` : ""}</span> : <span className="text-muted-foreground">Not recorded. A design imported from a code repo or design tool says where it came from.</span>)}
        {meta?.synced ? row("Synced", <span className="font-mono text-[12.5px]">{String(meta.synced)}</span>) : null}
        {d.def.lastChange && row("Last change", <span className="font-mono text-[12.5px]">{d.def.lastChange.via} by {d.def.lastChange.by}{d.def.lastChange.note ? ` · ${d.def.lastChange.note}` : ""}</span>)}
        {row("Roles", Object.keys(d.def.roles ?? {}).length ? <span className="font-mono text-xs">{Object.entries(d.def.roles!).map(([k, v]) => `${k} → ${v}`).join(", ")}</span> : <span className="text-muted-foreground">None: the design overrides roles by colour.</span>)}
      </dl></Card>
      <Card className="gap-2 p-4 text-sm">
        <p>Versions, sharing and comments are this Kage&apos;s own. Export it in the Claude Artifacts format (README.md and tokens.json), or have an agent import a new version:</p>
        <pre className="overflow-x-auto rounded-md bg-muted p-3 font-mono text-xs">{`kages designs export ${name} -o ./${name}\nkages designs import ./${name} --id ${d.def.id}`}</pre>
      </Card>
    </div>
  );
}
