// Trusted input for tests that drive a Kage inside its opaque, cross-origin frame.
// Chrome refuses programmatic focus() in a cross-origin iframe that has no user
// activation, and a synthetic element.click() grants none, so a test that focuses
// an element (or clicks a link that moves focus) from Runtime.evaluate silently
// leaves focus on <body>. Real readers always act through trusted input, so the
// tests must too: these helpers dispatch genuine mouse events at the host page.
import type { Cdp } from "../cli/screenshot.ts";

type Evaluate = (expression: string, target?: string) => Promise<any>;

async function clickAt(cdp: Cdp, hostSession: string, x: number, y: number): Promise<void> {
  for (const type of ["mousePressed", "mouseReleased"] as const)
    await cdp.send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 }, hostSession);
}

/** Click the centre of `selector` inside the (single) Kage frame with trusted input, as a reader would.
 * Coordinates are frame-relative rects offset by the iframe's position in the host viewport. */
export async function trustedClick(cdp: Cdp, hostSession: string, frameSession: string, evaluate: Evaluate, selector: string): Promise<void> {
  const inner = await evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`, frameSession);
  const frame = await evaluate("(()=>{const r=document.querySelector('iframe').getBoundingClientRect();return {x:r.left,y:r.top}})()", hostSession);
  await clickAt(cdp, hostSession, frame.x + inner.x, frame.y + inner.y);
}

/** Give the Kage frame user activation with a trusted click on its top-left corner, so a following
 * element.focus() is honoured. Caveat: that corner must be inert page padding in the fixture. */
export async function activateFrame(cdp: Cdp, hostSession: string, evaluate: Evaluate): Promise<void> {
  const frame = await evaluate("(()=>{const r=document.querySelector('iframe').getBoundingClientRect();return {x:r.left+2,y:r.top+2}})()", hostSession);
  await clickAt(cdp, hostSession, frame.x, frame.y);
}
