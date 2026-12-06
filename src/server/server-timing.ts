// Server-Timing for the API routes: how long each stage of one request took, readable in the browser's
// network panel and with curl -i, so latency can be split into auth, request parsing and the storage read
// without instrumenting production by hand. Durations only, never values.

/** Time stages in order; `header()` renders them as one Server-Timing value. */
export function stageTimer(now: () => number = () => performance.now()) {
  const stages: Array<[string, number]> = [];
  let last = now();
  return {
    /** Close the current stage under `name`. */
    mark(name: string) { const t = now(); stages.push([name, t - last]); last = t; },
    header(): string { return stages.map(([n, d]) => `${n};dur=${d.toFixed(1)}`).join(", "); },
  };
}
