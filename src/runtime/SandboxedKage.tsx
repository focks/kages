"use client";
// MessagePort possession is the frame's only authority. The parent owns the
// capability policy; frame messages cannot supply credentials or replace it.
import * as React from "react";
import type { KageRendererProps } from "./EmbeddedKageRenderer.tsx";
import { HostBridge } from "../host/bridge.ts";
import { slideLocation, slideHash } from "./slide-navigation.ts";
import { guideRoutes, chapterFromHash } from "./guide-navigation.ts";
import { docWithSharedView } from "./shared-view.ts";
import { htmlAffected, HTML_AFFECTED_MESSAGE } from "./html-security.ts";
import { sandboxHtml } from "./sandbox.ts";
import { playRequest, type PlayRequest } from "./play.ts";
import { VideoLightbox } from "./VideoLightbox.tsx";
import currentAssets from "../../public/ds/assets.json";
import frameRuntime from "../../public/runtime/frame.json";
import { Button } from "@/components/ui/button";

export function KageRenderer({ doc, system, className, onState, host, onLayout, onMetrics, onReady, onError, onPresentation, fill, navigation, design, dark: forceDark, presentation }: KageRendererProps) {
  const frame = React.useRef<HTMLIFrameElement>(null);
  const livePort = React.useRef<MessagePort | undefined>(undefined);
  const renderFrame = React.useRef<(() => void) | undefined>(undefined);
  const [origin, setOrigin] = React.useState("");
  const [height, setHeight] = React.useState(48);
  const [playing, setPlaying] = React.useState<PlayRequest | undefined>(undefined);
  const [approval, setApproval] = React.useState<{ name: string; resolve: (allow: boolean) => void } | null>(null);
  const askApproval = React.useRef<(name: string) => Promise<boolean>>(() => Promise.resolve(false));
  askApproval.current = (name) => new Promise<boolean>((resolve) => setApproval((open) => { open?.resolve(false); return { name, resolve }; })); // A newer request declines the one still waiting, so its call settles instead of hanging.
  const bridge = React.useMemo(() => { const b = new HostBridge(doc, { billing: "viewer", ...host }); if (!host?.model) b.permitAsk(); return b; }, [doc, host]); // The built-in stub costs nothing; a real gateway bills the viewer, so it waits for their consent.
  const current = React.useRef({ onState, bridge, onLayout, onMetrics, onReady, onError, onPresentation, presentation, host, askApproval });
  current.current = { onState, bridge, onLayout, onMetrics, onReady, onError, onPresentation, presentation, host, askApproval };
  const assets = doc.resolved?.assets ?? currentAssets;
  // Each document edit restarts execution and clears failed block boundaries.
  const frameDoc = React.useMemo(() => {
    // Refuse, never substitute: the pinned bundle is not loaded at all.
    if (htmlAffected(doc)) return { html: "", error: HTML_AFFECTED_MESSAGE };
    try { return { html: origin ? sandboxHtml(origin, assets.runtime ?? frameRuntime, assets.integrity, crypto.randomUUID(), assets.base, fill) : "", error: "" }; }
    catch (e) { return { html: "", error: `Artifact assets unavailable: ${(e as Error).message}` }; }
  }, [origin, doc, assets.integrity, fill]);
  const html = frameDoc.html;
  React.useEffect(() => { setOrigin(location.origin); }, []);
  React.useEffect(() => {
    if (!origin || !html) return;
    let port: MessagePort | undefined;
    let disposed = false;
    const routes = navigation ? guideRoutes(doc) : [];
    const dark = () => forceDark ?? document.documentElement.classList.contains("dark");
    let lastView = location.hash.split("~view=")[1] ?? "";
    const render = () => port?.postMessage({ type: "render", player: true, dark: dark(), chapter: chapterFromHash(location.hash, routes), props: { presentation: current.current.presentation ?? (navigation && doc.kind === "slides" ? { view: slideLocation(doc, location.hash)?.mode, index: Number(slideLocation(doc, location.hash)?.chapter ?? 1) - 1 } : undefined), doc: navigation ? docWithSharedView(doc, location.hash) : doc, system, design, fill, assetIntegrity: assets.integrity, dsBase: new URL(assets.base, origin).href } });
    renderFrame.current = render;
    const locationChanged = () => {
      if (!navigation) return;
      if (doc.kind === "slides" && !slideLocation(doc, location.hash)) return;
      const nextView = location.hash.split("~view=")[1] ?? "";
      if (navigation && nextView !== lastView) { lastView = nextView; render(); return; }
      const selected = doc.kind === "slides" ? slideLocation(doc, location.hash) : undefined;
      const chapter = doc.kind === "slides" ? selected?.chapter : chapterFromHash(location.hash, routes);
      if (chapter) port?.postMessage({ type: "location", chapter, mode: selected?.mode });
    };
    const connect = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || event.data?.type !== "kages-frame-ready" || port) return;
      const channel = new MessageChannel(); port = channel.port1; livePort.current = port;
      port.onmessage = async ({ data }) => {
        if (data?.type === "error" && typeof data.message === "string") {
          console.error("Kage frame:", data.message.slice(0, 500));
          current.current.onError?.(data.message.slice(0, 500));
        } else if (data?.type === "ready") {
          render();
        } else if (data?.type === "navigate" && typeof data.chapter === "string" && routes.includes(data.chapter)) {
          if (doc.kind === "slides") {
            const mode = ["normal", "present", "presenter"].includes(data.mode) ? data.mode : "normal";
            const next = slideHash(data.chapter, mode, slideLocation(doc, location.hash) ? location.hash : "");
            if (location.hash !== next) history.pushState(null, "", next);
            return;
          }
          const view = location.hash.includes("~view=") ? "~view=" + location.hash.split("~view=")[1] : "";
          if (location.hash !== "#" + data.chapter + view) history.pushState(null, "", "#" + data.chapter + view);
        } else if (data?.type === "settled") {
          current.current.onReady?.();
        } else if (data?.type === "layout" && Number.isFinite(data.height)) {
          if (Array.isArray(data.rects)) current.current.onLayout?.(data.rects.filter((r: { id: unknown; left: number; top: number; width: number; height: number }) => typeof r.id === "string" && [r.left, r.top, r.width, r.height].every(Number.isFinite)));
          if (data.metrics && typeof data.metrics === "object") current.current.onMetrics?.(data.metrics);
          const view = data.presentation, ids = doc.kind === "slides" ? doc.blocks[doc.root]?.slots?.children ?? [] : [];
          if (view && Number.isInteger(view.index) && ids[view.index] === view.id && ["normal", "present", "presenter", "print"].includes(view.mode) && view.stage && [view.stage.left, view.stage.top, view.stage.width, view.stage.height].every(Number.isFinite)) current.current.onPresentation?.(view);
          setHeight(Math.max(48, Math.min(12000, data.height)));
        } else if (data?.type === "state" && data.state && typeof data.state === "object" && !Array.isArray(data.state)) {
          current.current.onState?.(data.state);
        } else if (data?.type === "play") {
          const request = playRequest(data);
          if (request) setPlaying(request);
        } else if (data?.type === "host" && Number.isSafeInteger(data.id) && Array.isArray(data.args)) {
          const b = current.current.bridge;
          const [first, second, third] = data.args;
          let value: unknown = { ok: false, error: { code: "forbidden", msg: "invalid host request" } };
          try {
            if (data.method === "download" && first && typeof first === "object" && !Array.isArray(first)) value = b.download(first as { filename?: unknown; mime?: unknown; content?: unknown });
            else if (data.method === "connector" && typeof first === "string" && typeof second === "string") {
              // Viewer approval happens in host chrome, never inside the artifact frame.
              if (!b.connectorCall(first).ok && current.current.host?.connectors?.[first]) {
                const allowed = await current.current.askApproval.current(first);
                if (allowed) b.approveConnector(first);
              }
              value = await b.callConnector(first, second, (third ?? null) as any);
            } else if (typeof first === "string") {
              if (data.method === "ask" && (second === undefined || second && typeof second === "object")) value = await b.ask(first, second);
              else if (data.method === "load") value = await b.load(first);
              else if (data.method === "invokeAgent") value = await b.invokeAgent(first, second ?? null);
              else if (data.method === "emit") value = b.emit(first, second ?? null);
            }
          } catch { value = { ok: false, error: { code: "host_error", msg: "host request failed" } }; }
          if (!disposed) port!.postMessage({ type: "result", id: data.id, value });
        }
      };
      frame.current!.contentWindow!.postMessage({ type: "kages-connect" }, "*", [channel.port2]);
    };
    window.addEventListener("message", connect);
    window.addEventListener("hashchange", locationChanged);
    window.addEventListener("popstate", locationChanged);
    // The comment layer covers the frame and swallows the wheel; it hands the scroll back through this event.
    const frameEl = frame.current;
    const onScrollRequest = (e: Event) => { const d = (e as CustomEvent).detail; if (port && d && Number.isFinite(d.top) && Number.isFinite(d.left)) port.postMessage({ type: "scrollBy", left: d.left, top: d.top }); };
    frameEl?.addEventListener("kages-scroll", onScrollRequest);
    const onLocationRequest = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      if (doc.kind !== "slides" || !detail || !guideRoutes(doc).includes(detail.chapter)) return;
      port?.postMessage({ type: "location", chapter: detail.chapter, mode: "normal" });
      if (navigation) history.pushState(null, "", slideHash(detail.chapter, "normal", slideLocation(doc, location.hash) ? location.hash : ""));
    };
    frameEl?.addEventListener("kages-location", onLocationRequest);
    const observer = new MutationObserver(() => port?.postMessage({ type: "theme", dark: dark() }));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => { disposed = true; livePort.current = undefined; renderFrame.current = undefined; port?.close(); frameEl?.removeEventListener("kages-scroll", onScrollRequest); frameEl?.removeEventListener("kages-location", onLocationRequest); observer.disconnect(); window.removeEventListener("message", connect); window.removeEventListener("hashchange", locationChanged); window.removeEventListener("popstate", locationChanged); };
  }, [origin, html, doc, system, assets.base, navigation]);
  // Scalar dependencies avoid restarting inline print options on every ready
  // count update, while a changed view/index reaches the existing live frame.
  React.useEffect(() => { renderFrame.current?.(); }, [presentation?.view, presentation?.index, presentation?.single]);
  React.useEffect(() => { if (frameDoc.error) current.current.onError?.(frameDoc.error); }, [frameDoc.error]);
  // A new design or theme restyles the open frame; only a changed document reloads it.
  React.useEffect(() => { livePort.current?.postMessage({ type: "design", design, dark: forceDark }); }, [design, forceDark]);
  if (frameDoc.error) return <div role="alert" className="kg-missing">{frameDoc.error}</div>;
  const settleApproval = (allow: boolean) => { if (!approval) return; const resolve = approval.resolve; setApproval(null); resolve(allow); };
  return <>
    {playing && <VideoLightbox request={playing} onClose={() => { setPlaying(undefined); frame.current?.focus(); livePort.current?.postMessage({ type: "restoreFocus" }); }} />}
    <iframe ref={frame} title={doc.title || "Kage artifact"} className={className} srcDoc={html || undefined} allow="fullscreen" allowFullScreen sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-downloads" referrerPolicy="no-referrer" style={{ width: "100%", height: fill ? "100%" : height, border: 0, display: "block" }} />
    {approval && <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="kg-connector-approval-title" className="w-[min(24rem,calc(100vw-2rem))] rounded-xl border bg-background p-4 text-foreground shadow-pop">
        <h2 id="kg-connector-approval-title" className="font-display text-sm font-[650]">Allow connector access?</h2>
        <p className="mt-2 text-sm text-muted-foreground">This Kage wants to call the <strong className="text-foreground">{approval.name}</strong> connector on this page. Requests use your account; declining leaves the page on its fallback content.</p>
        <div className="mt-4 flex gap-2">
          <Button size="sm" onClick={() => settleApproval(true)}>Allow connector</Button>
          <Button size="sm" variant="outline" onClick={() => settleApproval(false)}>Decline</Button>
        </div>
      </div>
    </div>}
  </>;
}
