'use client';
// Each slide owns a host page: Chrome need not paginate through an oversized
// cross-origin iframe, and a sixty-slide talk never hits the page height cap.
import { useRef, useState } from 'react';
import type { KageDoc } from '../../engine/types.ts';
import { KageRenderer } from '../../runtime/KageRenderer.tsx';

/** Starting-state PDF with explicit readiness; notes and chrome never enter it. */
export function SlidesPrint({ doc }: { doc: KageDoc }) {
  const ids = doc.blocks[doc.root]?.slots?.children ?? [];
  const ready = useRef(new Set<number>()), started = useRef(0);
  const [count, setCount] = useState(0);
  return <div>
    <style>{'@page{size:16in 9in;margin:0}@media print{html,body{margin:0!important;padding:0!important}.slides-print-page{width:16in!important;height:9in!important;break-after:page;break-inside:avoid;overflow:hidden}.slides-print-page:last-child{break-after:auto}}'}</style>
    <div className="flex items-center gap-3 p-4 print:hidden">
      <span role="status">{count} of {ids.length} slides ready</span>
      <button className="rounded-md border border-input px-3 py-2 text-sm" disabled={count !== ids.length} onClick={() => window.print()}>Print / save PDF</button>
    </div>
    {ids.map((id, index) => <section key={id} className="slides-print-page" aria-label={'Print slide ' + (index + 1)}>
      <KageRenderer doc={doc} dark={false} presentation={{ view: 'print', index, single: true }} onReady={() => {
        if (!started.current) started.current = performance.now();
        ready.current.add(index); setCount(ready.current.size);
        if (ready.current.size === ids.length) document.documentElement.dataset.slidesPrintReady = String(performance.now());
      }} />
    </section>)}
  </div>;
}
