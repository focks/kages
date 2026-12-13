"use client";
// The player lives in the host page, not the artifact frame: YouTube needs a
// real embedding origin and referrer, which the sandboxed frame cannot give it.
// A native modal <dialog> makes the rest of the page inert, closes on Escape
// and, on close, the host refocuses the frame, which refocuses the play link.
import * as React from "react";
import { type PlayRequest, youtubeEmbedUrl } from "./play.ts";

export function VideoLightbox({ request, onClose }: { request: PlayRequest; onClose: () => void }) {
  const dialog = React.useRef<HTMLDialogElement>(null);
  // No close() in a cleanup: its close event fires a task later and would
  // dismiss the remounted dialog (React re-runs effects in development).
  // Unmounting removes the element, which already takes it off the top layer.
  React.useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (!d.open) d.showModal();
    // The dialog can sit inside another modal (the Library sheet) that closes on a
    // document-level Escape. Stop it here, natively: React's own handlers are
    // attached at the document root, too late to keep it from other listeners there.
    const keep = (e: KeyboardEvent) => { if (e.key === "Escape") e.stopPropagation(); };
    d.addEventListener("keydown", keep);
    return () => d.removeEventListener("keydown", keep);
  }, []);
  const box: React.CSSProperties = request.portrait
    ? { height: "min(88dvh, calc(92vw * 16 / 9))", aspectRatio: "9 / 16" }
    : { width: "min(92vw, calc(85dvh * 16 / 9))", aspectRatio: "16 / 9" };
  return (
    <dialog
      ref={dialog}
      aria-label={request.title || "YouTube video"}
      onClose={onClose}
      onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}
      style={{ position: "fixed", inset: 0, width: "100vw", height: "100dvh", maxWidth: "none", maxHeight: "none", margin: 0, padding: 0, border: 0, background: "rgb(0 0 0 / .86)", display: "grid", placeItems: "center" }}
    >
      <div style={{ display: "grid", gap: 10, justifyItems: "end" }}>
        <button type="button" onClick={() => dialog.current?.close()} autoFocus style={{ font: "500 14px system-ui", color: "#fff", background: "rgb(255 255 255 / .14)", border: 0, borderRadius: 8, padding: "8px 14px", cursor: "pointer" }}>Close</button>
        <iframe
          src={youtubeEmbedUrl(request)}
          title={request.title || "YouTube video"}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          style={{ ...box, border: 0, borderRadius: 12, background: "#000", display: "block" }}
        />
      </div>
    </dialog>
  );
}
