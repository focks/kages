'use client';
// Each slide owns a host page: Chrome need not paginate through an oversized
// cross-origin iframe, and a sixty-slide talk never hits the page height cap.
import { useEffect, useLayoutEffect, useState } from 'react';
import type { KageDoc } from '../../engine/types.ts';
import { KageRenderer } from '../../runtime/KageRenderer.tsx';

/** Starting-state PDF with explicit readiness; notes and chrome never enter it. */
export function SlidesPrint({ doc }: { doc: KageDoc }) {
  const ids = doc.blocks[doc.root]?.slots?.children ?? [];
  const [progress, setProgress] = useState<Record<number, { error?: string }>>({});
  const count = Object.values(progress).filter(result => !result.error).length;
  const failures = Object.entries(progress).filter(([, result]) => result.error);
  // Reset before child passive effects can report an asset failure; resetting
  // afterward would erase that error and leave only the deadline fallback.
  useLayoutEffect(() => { setProgress({}); }, [doc]);
  useEffect(() => {
    // A missing frame handshake has no error callback. Bound the wait so one
    // unavailable asset cannot permanently disable the reader's print action.
    const deadline = setTimeout(() => setProgress(previous => {
      const next = { ...previous };
      ids.forEach((_, index) => { if (!next[index]) next[index] = { error: 'Did not become ready within 30 seconds.' }; });
      return next;
    }), 30_000);
    return () => clearTimeout(deadline);
  }, [doc]);
  useEffect(() => {
    if (count === ids.length) document.documentElement.dataset.slidesPrintReady = String(performance.now());
    else delete document.documentElement.dataset.slidesPrintReady;
    return () => { delete document.documentElement.dataset.slidesPrintReady; };
  }, [count, ids.length]);
  return <div>
    <style>{'@page{size:16in 9in;margin:0}@media print{html,body{margin:0!important;padding:0!important}.slides-print-page{width:16in!important;height:9in!important;break-after:page;break-inside:avoid;overflow:hidden}.slides-print-page:last-child{break-after:auto}}'}</style>
    <div className="flex items-center gap-3 p-4 print:hidden">
      <span role="status">{count} of {ids.length} slides ready</span>
      <button className="rounded-md border border-input px-3 py-2 text-sm" disabled={count !== ids.length && !failures.length} onClick={() => window.print()}>{failures.length ? 'Print / save PDF anyway' : 'Print / save PDF'}</button>
    </div>
    {failures.length > 0 && <div role="alert" className="px-4 pb-4 text-sm text-foreground print:hidden">
      <p>Some slides may be incomplete. You can print the available slides or reload to try again.</p>
      <ul>{failures.map(([index, result]) => <li key={index}>Slide {Number(index) + 1}: {String(doc.blocks[ids[Number(index)]]?.props?.title ?? ids[Number(index)])} — {result.error}</li>)}</ul>
    </div>}
    {ids.map((id, index) => <section key={id} className="slides-print-page" aria-label={'Print slide ' + (index + 1)}>
      <KageRenderer doc={doc} dark={false} presentation={{ view: 'print', index, single: true }} onReady={() => setProgress(previous => previous[index] ? previous : { ...previous, [index]: {} })} onError={message => setProgress(previous => ({ ...previous, [index]: { error: message } }))} />
    </section>)}
  </div>;
}
