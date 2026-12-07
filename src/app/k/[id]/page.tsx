"use client";

// A Kage's one link: /k/<uuid>. The path is the Kage's opaque uuid (not its
// name slug), so the link doesn't reveal the identity and isn't guessable.
// Access is the store's call (server/shared-doc): a signed-in owner gets the
// current draft from their own workspace, as the old /preview did; everyone
// else gets the published link/public head, so a private Kage's link 404s for
// an outsider. The Kage renders in its OWN design
// system — the system is fixed at creation and not swappable here.

import { Suspense, use, useEffect, useState, useRef } from "react";
import { CommentStage } from "@/components/dashboard/comments/comment-stage";
import { useGuestComments } from "@/components/dashboard/comments/use-guest-comments";
import type { KageDoc, Json } from "@/engine/types";
import { KageUsage } from "@/components/dashboard/kage-usage";
import { PublishedActions } from "@/components/dashboard/published-actions";
import { SlidesPrint } from "@/components/dashboard/slides-print";
import { KageRenderer } from "@/runtime/SandboxedKage";
import { DesignPage } from "@/components/dashboard/designs/design-page";
import { ShareFeedback } from "@/components/dashboard/share-feedback";
import { Palette } from "lucide-react";

export default function SharedKagePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [doc, setDoc] = useState<KageDoc | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const guest = useGuestComments(id);
  const [present, setPresent] = useState(false);
  useEffect(() => { const exit = (event: KeyboardEvent) => { if (event.key === "Escape") setPresent(false); }; window.addEventListener("keydown", exit); return () => window.removeEventListener("keydown", exit); }, []);
  const readerState = useRef<Record<string, Json> | undefined>(undefined);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [printView, setPrintView] = useState(false), [printReady, setPrintReady] = useState(false);
  const [printTooTall, setPrintTooTall] = useState(false);

  // Read through the dedicated public route (resolves across workspaces), not the
  // per-workspace operation dispatcher.
  useEffect(() => {
    readerState.current = undefined;
    setPrintView(new URL(location.href).searchParams.get("print") === "1");
    // The layout's inline script usually started this request with the HTML; take it once, for this id only.
    const w = window as { __kagesShared?: { id: string; res: Promise<Response> } };
    const early = w.__kagesShared?.id === id ? w.__kagesShared.res : null;
    delete w.__kagesShared;
    (early ?? fetch(`/api/shared/${encodeURIComponent(id)}`))
      .then(async (r) => { const d = await r.json(); if (!r.ok) throw new Error(d?.error?.msg || r.statusText); return d as KageDoc; })
      .then((d) => setDoc(d))
      .catch((e) => setErr(String((e as Error).message || e)));
  }, [id]);

  if (err) {
    return (
      <div className="grid min-h-svh place-items-center p-6 text-center">
        <div>
          <h1 className="font-display text-lg font-[650]">This Kage isn’t available</h1>
          <p className="mt-1 text-sm text-muted-foreground">{err} — the link may be private or no longer shared.</p>
        </div>
      </div>
    );
  }
  if (!doc) return <div className="grid min-h-svh place-items-center p-6 text-sm text-muted-foreground">Loading…</div>;

  // A design system is a Kage with no blocks: its link opens its browsable page (Claude Artifacts' Design System view).
  if (doc.kind === "design-system") return <DesignSystemView doc={doc} uuid={id} />;

  if (printView && doc.kind === "slides") return <SlidesPrint doc={doc} />;

  if (printView) return <div className="bg-background">
    <div className="flex flex-wrap items-center gap-3 border-b p-4 print:hidden">
      <a className="text-sm text-wire underline" href={`/k/${id}`}>Back to interactive Kage</a>
      <span className="flex-1 text-sm text-muted-foreground">Published starting view. Save as PDF in your browser’s print dialog; enable background graphics to preserve the colors.</span>
      <button className="rounded-md border border-input px-3 py-2 text-sm disabled:opacity-50" disabled={!printReady || printTooTall} onClick={() => window.print()}>Print / save PDF</button>
    </div>
    {printTooTall && <p role="alert" className="p-4 text-sm">This document exceeds the print view’s 12,000px limit. Split it into shorter Kages before printing to avoid cutting off content.</p>}
    <KageRenderer doc={doc} dark={false} onReady={() => setPrintReady(true)} onMetrics={metrics => setPrintTooTall(metrics.scrollHeight > 12000)} />
  </div>;

  return (
    <div className="relative flex h-dvh flex-col overflow-hidden bg-background">
      <link rel="alternate" type="text/markdown" href={`/k/${id}.md`} />
      {/* One bar: the title on the left, the comment toggle on the right. The design system and version are machine detail, so they live in the tooltip, not the chrome. */}
      <header hidden={present} className={present ? "hidden" : "flex min-h-12 shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-2"}>
        <span title={doc.system} className="min-w-0 flex-1 truncate font-display text-[15px] font-[650] tracking-[-0.01em]">{doc.title}</span>
        {/* The design system this Kage is built on, as its version pinned it. /designs/<id> resolves to its page for
            anyone who can open it, else to the list. */}
        {doc.resolved?.design && <a href={`/designs/${encodeURIComponent(doc.resolved.design.id)}`} className="inline-flex shrink-0 items-center gap-1 text-xs text-muted-foreground hover:text-foreground" title="Design system"><Palette aria-hidden className="size-3.5" />{doc.resolved.design.name}</a>}
        <PublishedActions doc={doc} uuid={id} readerState={() => readerState.current} onPresent={() => setPresent(true)} />
        <div ref={setSlot} className="flex shrink-0 items-center gap-1" />
        <KageUsage name={doc.id} uuid={id} placement="header" className="basis-full sm:basis-auto" />
      </header>
      {/* Comment mode for visitors: click anything and a comment window opens there. They can only add notes. */}
      <div className="flex min-h-0 flex-1 flex-col">
        <CommentStage doc={doc} api={guest} toolbarSlot={slot} className="min-h-0 flex-1" fill navigation onState={state => { readerState.current = state; }} />
      </div>
      {present && <button className="fixed right-3 top-3 z-40 rounded-md border border-input bg-background px-3 py-2 text-xs" onClick={() => setPresent(false)}>Exit presentation</button>}
    </div>
  );
}

/** A design system's /k page: the same one-bar header as any Kage (title, agent usage), then its browsable page. */
function DesignSystemView({ doc, uuid }: { doc: KageDoc; uuid: string }) {
  return (
    <div className="min-h-dvh bg-background">
      <header className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-2">
        <span className="min-w-0 flex-1 truncate font-display text-[15px] font-[650] tracking-[-0.01em]">{doc.title}</span>
        <KageUsage name={doc.id} uuid={uuid} placement="header" className="basis-full sm:basis-auto" />
      </header>
      {/* Whole-Kage feedback for whoever opened the link: a design system has no blocks to pin a note to, so this is
          the same "Give feedback" control any shared Kage has, posting to its guest feedback API. */}
      <ShareFeedback uuid={uuid} doc={doc} />
      {/* The page keeps its open tab in ?tab=, and useSearchParams needs a Suspense boundary. */}
      <Suspense><DesignPage doc={doc} uuid={uuid} /></Suspense>
    </div>
  );
}
