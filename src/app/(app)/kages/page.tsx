"use client";

// Home: your Kages, most recently updated first, with a search box and one
// filter (All, Pinned, or a project when the workspace has any). This is the
// only list of Kages in the app; there is no separate dashboard or library. Kages
// are made by agents (CLI, MCP, REST), never here, so an empty workspace points
// at the agent setup instead of a form. A card opens into the slide-over detail
// panel; the view lives in the URL, so a filtered view is a link and Back closes
// the panel. Old ?sort=/?group=/?state= links still apply through the library
// model, and their chips let you clear them. All reads and writes are the one
// operation set over REST. See the dashboard-over-adapters skill.

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Folder, Search, X } from "lucide-react";
import { toast } from "sonner";
import { KageTile } from "@/components/dashboard/library/kage-tile";
import { ShareSheet } from "@/components/dashboard/share-menu";
import { DetailSheet, type VersionMeta } from "@/components/dashboard/library/detail-sheet";
import { useComments } from "@/components/dashboard/comments/use-comments";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { op, type KageCard } from "@/components/dashboard/kage-ui";
import { activeChips, filterCards, groupCards, parsePins, parseQuery, serializeQuery, sortCards, type Query } from "@/components/dashboard/library-model";
import { NPX } from "@/onboarding/steps";
import type { KageDoc } from "@/engine/types";
import { filterOptions, filterPatch, filterValue } from "./home-filter";
import { WorkspaceSwitcher } from "@/components/dashboard/workspace-switcher";

const PINS_KEY = "kages.pins";
const overline = "font-mono text-[11px] leading-[14px] font-medium uppercase tracking-[0.06em] text-muted-foreground";
// The onboarding guide's "MCP without install" connect step, first line: the one command that gives Claude Code Kages.
const CONNECT = `claude mcp add kages -- ${NPX} mcp`;
const CLEARED: Partial<Query> = { q: "", scope: "auto", repo: "", states: [], systems: [], modes: [] };

function HomeInner() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const paramString = params.toString();
  const query = useMemo(() => parseQuery(new URLSearchParams(paramString)), [paramString]);
  const openName = params.get("id");
  // Another workspace you are a member of (the switcher); absent means your own. op() sends it as a header.
  const ws = params.get("ws");

  const [cards, setCards] = useState<KageCard[] | null>(null);
  const [workspace, setWorkspace] = useState("workspace");
  const [projects, setProjects] = useState<string[]>([]);
  const [pins, setPins] = useState<Set<string>>(new Set());
  const [doc, setDoc] = useState<KageDoc | null>(null);
  const [versions, setVersions] = useState<VersionMeta[]>([]);
  const [describe, setDescribe] = useState("");
  // Which Kage the Share control is open for; the tile and the detail sheet both set it.
  const [shareName, setShareName] = useState<string | null>(null);
  const comments = useComments(doc ? openName : null);
  const [text, setText] = useState(query.q);
  const searchRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  // --- URL is the state ------------------------------------------------------
  // Filters replace history (a filter tweak is not a place you navigate back to);
  // opening a Kage pushes it, so Back closes the panel the way people expect.
  const go = useCallback((next: URLSearchParams, push = false) => {
    if (ws) next.set("ws", ws);
    const qs = next.toString();
    (push ? router.push : router.replace)(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [pathname, router, ws]);
  const switchWorkspace = useCallback((to: string | null) => {
    setCards(null);
    router.push(to ? `${pathname}?ws=${encodeURIComponent(to)}` : pathname, { scroll: false });
  }, [pathname, router]);
  const setQuery = useCallback((patch: Partial<Query>) => {
    const next = serializeQuery({ ...query, ...patch });
    if (openName) next.set("id", openName);
    go(next);
  }, [query, openName, go]);
  const open = useCallback((name: string | null) => {
    const next = serializeQuery(query);
    if (name) next.set("id", name);
    go(next, true);
  }, [query, go]);

  // Typing updates the box instantly and the URL after a short pause, so the
  // address bar does not thrash and the history stays clean.
  useEffect(() => { setText(query.q); }, [query.q]);
  useEffect(() => {
    if (text === query.q) return;
    const t = setTimeout(() => setQuery({ q: text }), 180);
    return () => clearTimeout(t);
  }, [text, query.q, setQuery]);

  // --- data ------------------------------------------------------------------
  const refresh = useCallback(async () => {
    try {
      // list_projects (not list_repos) so a project with no Kages yet is still a filter choice.
      const [k, r] = await Promise.all([op<KageCard[]>("list_kages"), op<{ workspace: string; projects: { project: string }[] }>("list_projects")]);
      setCards(k); setWorkspace(r.workspace); setProjects(r.projects.map((p) => p.project));
    } catch (e) { toast.error(String((e as Error).message)); }
  }, [ws]); // ws is not read here: op() takes it from the URL, and listing it re-fetches on a switch
  useEffect(() => { refresh(); }, [refresh]);

  useEffect(() => { try { setPins(parsePins(localStorage.getItem(PINS_KEY))); } catch { /* storage unavailable: pins last for the session */ } }, []);
  const togglePin = useCallback((name: string) => {
    setPins((prev) => {
      const next = new Set(prev); if (!next.delete(name)) next.add(name);
      try { localStorage.setItem(PINS_KEY, JSON.stringify([...next])); } catch { /* ignore */ }
      return next;
    });
  }, []);

  // Detail loads only for the open Kage. The preview goes first; history and the text view (and the
  // comments and designs, keyed on `doc`) follow it, so the slowest read never holds the page back.
  useEffect(() => {
    setDoc(null); setVersions([]); setDescribe("");
    if (!openName) return;
    let live = true;
    const fail = (e: unknown) => { if (live) toast.error(String((e as Error).message)); };
    op<KageDoc>("get_kage", { name: openName }).then((d) => {
      if (!live) return;
      setDoc(d);
      return Promise.all([op<VersionMeta[]>("list_versions", { name: openName }), op<string>("describe_kage", { name: openName })])
        .then(([v, desc]) => { if (live) { setVersions(v); setDescribe(desc); } });
    }).catch(fail);
    return () => { live = false; };
  }, [openName]);

  // --- derived view ----------------------------------------------------------
  const all = cards ?? [];
  const visible = useMemo(() => sortCards(filterCards(all, query, pins, openName ?? undefined), query.sort), [all, query, pins, openName]);
  const shared = all.find((c) => c.name === shareName) ?? null;
  const groups = useMemo(() => groupCards(visible, query.group), [visible, query.group]);
  // Search and project belong to their own controls; only filters an old link carried show as chips.
  const chips = activeChips(query).filter((c) => c.key !== "q" && c.key !== "repo");
  // A project named in the URL stays selectable even before list_projects answers.
  const options = filterOptions(query.repo ? [...projects, query.repo] : projects, query.kind === "design-system" || all.some((c) => c.docKind === "design-system"));
  const value = filterValue(query);
  const current = all.find((c) => c.name === openName) ?? null;
  const empty = cards !== null && cards.length === 0;

  // --- actions ---------------------------------------------------------------
  async function exportJson(name: string) {
    const json = await op<string>("export_kage", { name, format: "json" });
    const blob = new Blob([typeof json === "string" ? json : JSON.stringify(json, null, 2)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${name}.kage.json`; a.click();
  }
  async function duplicateKage(name: string) {
    try {
      const r = await op<{ version?: { name: string } }>("clone_kage", { name });
      toast.success("Duplicated as a private copy"); await refresh();
      if (r?.version?.name) open(r.version.name);
    } catch (e) { toast.error(String((e as Error).message)); }
  }
  // Preview opens the Kage's one link, /k/<uuid>, in a new tab: the owner sees the current draft there too,
  // so the tab they open is the link they would share.
  function previewCard(card: KageCard) { window.open(`/k/${card.uuid}`, "_blank", "noopener"); }

  // --- keyboard --------------------------------------------------------------
  // "/" jumps to search (the convention in every list-heavy tool); arrows move
  // between cards in reading order. Both stand down while typing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing = !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
      if (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey) { e.preventDefault(); searchRef.current?.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  function onResultsKey(e: React.KeyboardEvent) {
    if (!["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft"].includes(e.key)) return;
    const targets = Array.from(resultsRef.current?.querySelectorAll<HTMLElement>("[data-open]") ?? []);
    const i = targets.indexOf(document.activeElement as HTMLElement);
    if (i < 0) return;
    const next = targets[i + (e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1)];
    if (next) { e.preventDefault(); next.focus(); next.scrollIntoView({ block: "nearest" }); }
  }

  return (
    <div className="flex h-[calc(100svh-3.5rem)] flex-col">
      {!empty && (
        <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2.5 md:px-6">
          <div className="relative min-w-48 flex-1 md:max-w-md">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input ref={searchRef} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") { setText(""); (e.target as HTMLInputElement).blur(); } }}
              placeholder="Search Kages…" aria-label="Search Kages" className="pr-8 pl-8" />
            {text ? (
              <button type="button" aria-label="Clear search" onClick={() => { setText(""); searchRef.current?.focus(); }} className="absolute top-1/2 right-2 grid size-5 -translate-y-1/2 place-items-center rounded-sm text-muted-foreground hover:bg-accent"><X className="size-3.5" /></button>
            ) : (
              <kbd aria-hidden className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 rounded-sm border px-1.5 font-mono text-[11px] text-muted-foreground">/</kbd>
            )}
          </div>
          <WorkspaceSwitcher current={ws} onChange={switchWorkspace} />
          <Select value={value} onValueChange={(v) => v && setQuery(filterPatch(v))}>
            <SelectTrigger className="w-40" aria-label="Show"><SelectValue>{options.find((o) => o.value === value)?.label ?? "All"}</SelectValue></SelectTrigger>
            <SelectContent>
              {options.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.value.startsWith("project:") ? <span className="inline-flex items-center gap-1.5 font-mono text-[13px]"><Folder aria-hidden className="size-3.5" />{o.label}</span> : o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
                  <p className="ml-auto text-sm text-muted-foreground" aria-live="polite">{cards ? `${visible.length} of ${all.length}` : "Loading…"}</p>
        </div>
      )}

      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2 md:px-6" aria-label="Active filters">
          {chips.map((c) => (
            <button key={c.key} type="button" onClick={() => setQuery(c.clear)} aria-label={`Remove filter ${c.label}`}
              className="inline-flex items-center gap-1 rounded-sm bg-muted py-0.5 pr-1 pl-2 text-xs hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
              {c.label}<X className="size-3.5 text-muted-foreground" aria-hidden />
            </button>
          ))}
        </div>
      )}

      <div ref={resultsRef} onKeyDown={onResultsKey} className="@container min-h-0 flex-1 overflow-y-auto px-4 py-4 md:px-6" aria-busy={cards === null}>
        {cards === null && (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(16rem,1fr))] gap-4">{[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-56 rounded-xl" />)}</div>
        )}

        {empty && ws && (
          <div className="mx-auto mt-16 max-w-lg">
            <WorkspaceSwitcher current={ws} onChange={switchWorkspace} />
            <h2 className="mt-4 font-display text-lg font-[650]">Nothing shared with you here yet</h2>
            <p className="mt-1 text-sm text-muted-foreground">Kages the owner shares with “Workspace” appear here.</p>
          </div>
        )}
        {empty && !ws && (
          <div className="mx-auto mt-16 max-w-lg">
            <h2 className="font-display text-lg font-[650]">No Kages yet</h2>
            <p className="mt-1 text-sm text-muted-foreground">Your agent makes Kages, and they appear here. Connect it to Kages once from your terminal:</p>
            <pre className="mt-3 rounded-md border bg-muted px-3 py-2 font-mono whitespace-pre-wrap break-all text-[12.5px] leading-[18px]">{CONNECT}</pre>
            <p className="mt-3 text-sm text-muted-foreground">Then ask it for one, for example: <span className="text-foreground">“Make me a Kage that tracks our launch checklist.”</span></p>
            <p className="mt-4 text-sm"><Link href="/onboarding" className="text-wire underline underline-offset-2">Full setup guide</Link><span className="text-muted-foreground"> · Codex, Cursor and the installed CLI</span></p>
          </div>
        )}

        {cards !== null && !empty && visible.length === 0 && (
          <div className="mx-auto mt-16 max-w-md text-center">
            <h2 className="font-display text-lg font-[650]">No Kages match</h2>
            <p className="mt-1 text-sm text-muted-foreground">{value === "pinned" && !query.q ? "Pin a Kage from its ⋯ menu to keep it here." : "Nothing fits this search or filter."}</p>
            <Button className="mt-4" variant="outline" onClick={() => { setText(""); setQuery(CLEARED); }}>Show all Kages</Button>
          </div>
        )}

        {groups.map((g) => (
          <section key={g.key} aria-label={g.label || "Kages"} className={cn(g.label && "mb-8")}>
            {g.label && <h2 className={cn(overline, "mb-3")}>{g.label}<span className="font-normal normal-case tracking-normal"> · {g.items.length}</span></h2>}
            <div className="grid grid-cols-[repeat(auto-fill,minmax(16rem,1fr))] gap-4">
              {g.items.map((c) => <KageTile key={c.name} card={c} designUuid={c.design ? all.find((x) => x.docKind === "design-system" && x.name === c.design!.id)?.uuid : undefined} selected={c.name === openName} pinned={pins.has(c.name)} onOpen={open} onPin={togglePin} onPreview={previewCard} onShare={(card) => setShareName(card.name)} />)}
            </div>
          </section>
        ))}
      </div>

      <DetailSheet card={current} doc={doc} designUuid={current?.design ? all.find((x) => x.docKind === "design-system" && x.name === current.design!.id)?.uuid : undefined} versions={versions} describe={describe} comments={comments} workspace={workspace} projects={projects}
        onClose={() => open(null)} onFullscreen={() => current && window.open(`/k/${current.uuid}`, "_blank", "noopener")}
        onShare={() => current && setShareName(current.name)} onDuplicate={duplicateKage} onExport={exportJson}
        onChanged={async () => { await refresh(); }} onDeleted={async () => { open(null); await refresh(); }} />

      <ShareSheet card={shared} open={!!shared} onOpenChange={(o) => { if (!o) setShareName(null); }} onChanged={refresh} />
    </div>
  );
}

export default function HomePage() {
  return <Suspense fallback={<div className="p-6 text-sm text-muted-foreground">Loading…</div>}><HomeInner /></Suspense>;
}
