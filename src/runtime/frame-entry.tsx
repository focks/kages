// This entry is bundled separately from Next: opaque frames receive data, never
// dashboard code or ambient credentials. Only a transferred port can invoke it.
import { measurePage } from "./measure.mjs";
import * as React from "react";
import { createRoot } from "react-dom/client";
import { EmbeddedKageRenderer, type KageRendererProps } from "./EmbeddedKageRenderer.tsx";
import type { HostBridge } from "../host/bridge.ts";
import { playRequest } from "./play.ts";

const root = createRoot(document.getElementById("root")!);
let port: MessagePort | undefined;
window.addEventListener("error", event => { if (event.error) port?.postMessage({ type: "error", message: event.message }); });
window.addEventListener("unhandledrejection", event => port?.postMessage({ type: "error", message: String(event.reason) }));
let revision = 0;
let renderStarted = 0;
let firstSlideMs: number | undefined;
let current: KageRendererProps | undefined;
// Set by the host on each render: only a host that draws a player says so; raw embeds never do.
let player = false;
// The element that started playback; the host cannot reach it across the frame boundary, so it asks us to refocus it.
let playTrigger: HTMLElement | null = null;
let sequence = 0;
const pending = new Map<number, (v: unknown) => void>();
const rpc = (method: string, args: unknown[]) => new Promise<unknown>(resolve => {
  const id = ++sequence;
  pending.set(id, resolve);
  port!.postMessage({ type: "host", id, method, args });
});
const bridge = {
  ask: (...args: unknown[]) => rpc("ask", args),
  invokeAgent: (...args: unknown[]) => rpc("invokeAgent", args),
  load: (...args: unknown[]) => rpc("load", args),
  emit: (...args: unknown[]) => { void rpc("emit", args); },
  download: (...args: unknown[]) => rpc("download", args),
  callConnector: (...args: unknown[]) => rpc("connector", args),
} as unknown as Pick<HostBridge, "ask" | "invokeAgent" | "load" | "emit" | "download" | "callConnector">;

window.addEventListener("message", event => {
  if (event.source !== parent || event.data?.type !== "kages-connect" || port || !event.ports[0]) return;
  port = event.ports[0];
  port.onmessage = ({ data }) => {
    if (data.type === "location" && typeof data.chapter === "string" && /^(?:[a-z][a-z0-9-]{0,47}|[1-9][0-9]?)$/.test(data.chapter)) {
      document.documentElement.dataset.kagesChapter = data.chapter;
      window.dispatchEvent(new CustomEvent("kages-location", { detail: { chapter: data.chapter, mode: ["normal", "present", "presenter"].includes(data.mode) ? data.mode : undefined } }));
      return;
    }
    if (data.type === "result") { pending.get(data.id)?.(data.value); pending.delete(data.id); return; }
    if (data.type === "scrollBy" && Number.isFinite(data.top) && Number.isFinite(data.left)) { scrollBy(data.left, data.top); return; }
    // A design edit restyles the page in place: same key, so the Kage keeps its state and the frame does not reload.
    if (data.type === "design" && current) {
      current = { ...current, design: data.design };
      if (typeof data.dark === "boolean") document.documentElement.classList.toggle("dark", data.dark);
      root.render(<EmbeddedKageRenderer key={revision} {...current} bridge={bridge} onState={state => port!.postMessage({ type: "state", state })} />);
      return;
    }
    if (data.type === "restoreFocus") {
      const trigger = playTrigger; playTrigger = null;
      if (!trigger?.isConnected) return;
      // The host focuses this frame just before sending this; across processes that focus
      // lands after the message, and an element focused before it is dropped.
      if (document.hasFocus()) trigger.focus(); else addEventListener("focus", () => trigger.focus(), { once: true });
      return;
    }
    if (data.type === "theme") { document.documentElement.classList.toggle("dark", !!data.dark); return; }
    if (data.type !== "render") return;
    renderStarted = performance.now(); firstSlideMs = undefined;
    current = data.props as KageRendererProps;
    player = data.player === true;
    document.documentElement.dataset.kagesChapter = typeof data.chapter === "string" && /^(?:[a-z][a-z0-9-]{0,47}|[1-9][0-9]?)$/.test(data.chapter) ? data.chapter : "";
    document.documentElement.classList.toggle("dark", !!data.dark);
    root.render(<EmbeddedKageRenderer key={++revision} {...current} bridge={bridge} onState={state => port!.postMessage({ type: "state", state })} />);
  };
  port.postMessage({ type: "ready" });
});
// Only chapter slugs cross this boundary; the host validates against its guide.
window.addEventListener("kages-navigate", ((event: CustomEvent) => {
  const chapter = event.detail?.chapter;
  if (typeof chapter === "string" && /^(?:[a-z][a-z0-9-]{0,47}|[1-9][0-9]?)$/.test(chapter)) port?.postMessage({ type: "navigate", chapter, mode: event.detail?.mode });
}) as EventListener);
// Cancelling tells the youtube block the host will play it; otherwise its link opens YouTube in a new tab.
window.addEventListener("kages-play", ((event: CustomEvent) => {
  const request = playRequest(event.detail);
  if (!request || !player || !port) return;
  event.preventDefault();
  // The block dispatches from its link, so the target is the trigger even if the frame was not focused.
  playTrigger = event.target instanceof HTMLElement ? event.target : null;
  port.postMessage({ type: "play", ...request });
}) as EventListener);
// Union display:contents wrappers so discussion pins keep their semantic anchors.
function rectOf(el: Element, depth = 0): DOMRect | { left: number; top: number; width: number; height: number } | null {
  const r = el.getBoundingClientRect();
  if (r.width || r.height) return r;
  if (depth > 4) return null;
  const kids = [...el.children].map(e => rectOf(e, depth + 1)).filter(r => r !== null);
  if (!kids.length) return null;
  const left = Math.min(...kids.map(r => r.left)), top = Math.min(...kids.map(r => r.top));
  return { left, top, width: Math.max(...kids.map(r => r.left + r.width)) - left, height: Math.max(...kids.map(r => r.top + r.height)) - top };
}
let scheduled = false;
let scheduledFrame = 0;
let metricsDirty = true;
let settledRevision = 0;
function report() {
  scheduled = false;
  scheduledFrame = 0;
  // Wheel frames only move comment anchors. Scanning every descendant for overflow
  // and image/text diagnostics on every scroll forced unnecessary layout work.
  const firstStage = document.querySelector(".kg-slides [data-current-stage],.kg-deck__stage");
  if (firstSlideMs === undefined && renderStarted && firstStage?.getBoundingClientRect().width) firstSlideMs = performance.now() - renderStarted;
  const measured = metricsDirty ? measurePage() : undefined;
  const metrics = measured && { ...measured, ...(firstSlideMs === undefined ? {} : { firstSlideMs }) };
  metricsDirty = false;
  const presentation = document.querySelector<HTMLElement>(".kg-slides");
  const stage = presentation?.querySelector<HTMLElement>("[data-current-stage]");
  const rects = [...document.querySelectorAll("[data-block]")].flatMap(el => {
    if (el.closest("[data-slide-preview]")) return [];
    const r = presentation && el.getAttribute("data-block") === current?.doc.root && stage ? stage.getBoundingClientRect() : rectOf(el);
    return r ? [{ id: el.getAttribute("data-block"), left: r.left, top: r.top, width: r.width, height: r.height }] : [];
  });
  port?.postMessage({ type: "layout", rects, metrics, presentation: presentation ? { id: presentation.dataset.slideId, index: Number(presentation.dataset.slideIndex), mode: presentation.dataset.mode, stage: stage ? { left: stage.getBoundingClientRect().left, top: stage.getBoundingClientRect().top, width: stage.getBoundingClientRect().width, height: stage.getBoundingClientRect().height } : undefined } : undefined, height: Math.ceil(document.body.getBoundingClientRect().height) });
  if ((document.querySelector(".kg-kage") || document.querySelector(".kg-missing")) && settledRevision !== revision) {
    settledRevision = revision;
    const current = revision;
    void document.fonts.ready.then(async () => {
      await Promise.race([Promise.all([...document.images].map(i => i.decode().catch(() => {}))), new Promise(r => setTimeout(r, 4000))]);
      setTimeout(() => { if (current === revision) { metricsDirty = true; report(); port?.postMessage({ type: "settled" }); } }, 180);
    });
  }
}
function schedule(measure = true) {
  metricsDirty ||= measure;
  // Chrome suspends RAF in offscreen frames. A print view waits for every slide,
  // including those below the fold, so its readiness cannot depend on visibility.
  if (current?.presentation?.view === "print") {
    if (scheduledFrame) { cancelAnimationFrame(scheduledFrame); scheduledFrame = 0; scheduled = false; }
    if (!scheduled) { scheduled = true; setTimeout(report, 0); }
  } else if (!scheduled) { scheduled = true; scheduledFrame = requestAnimationFrame(report); }
}
// Scroll containment belongs to sandboxHtml: only fill frames own their scrolling.
new ResizeObserver(() => schedule()).observe(document.body);
// In a fill frame this document scrolls, which moves every block's rect; comment pins follow those rects.
addEventListener("scroll", () => schedule(false), { passive: true });
new MutationObserver(() => schedule()).observe(document.getElementById("root")!, { attributes: true, childList: true, subtree: true });
parent.postMessage({ type: "kages-frame-ready" }, "*");
