// The `render_kage` MCP tool: the visual review loop for agents. It returns the
// screenshot as an image content block (so a vision model literally sees the
// page) with the objective findings as text. Local-only: it needs Chrome and a
// running app, so it is added to the stdio server and never to the hosted route.

import type { KageDoc } from "../engine/types.ts";
import type { LocalTools } from "../adapters/mcp.ts";
import { screenshotDoc, parseWidths, DEFAULTS } from "./screenshot.ts";

export function renderTool(resolve: (nameOrFile: string) => KageDoc | Promise<KageDoc>): LocalTools {
  return {
    tools: [{
      name: "render_kage",
      description: "Render a stored Kage (by name) or a document in a headless browser and return a screenshot plus checks: blocks that failed to render, sideways scroll, broken images, console errors. Use it to look at your own work. Needs Chrome and a running Kages app.",
      inputSchema: {
        type: "object",
        properties: {
          name: { type: "string", description: "A stored Kage name or a .kage.json path" },
          doc: { type: "object", description: "A full document to render instead of a stored one" },
          width: { type: "number", description: "Viewport width in px (240–3840), default 1200. Try 390 for mobile." },
          slide: { type: "integer", minimum: 1, maximum: 60, description: "One-based slide number for a slides Kage" },
          view: { type: "string", enum: ["normal", "present", "presenter"], description: "Presentation screenshot view; does not itself request fullscreen" },
          dark: { type: "boolean", description: "Render in the dark theme" },
          system: { type: "string", description: "Override the design system (core, ledger, atelier)" },
        },
      },
    }],
    async call(name, args) {
      if (name !== "render_kage") return undefined;
      try {
        const doc = (args.doc as KageDoc | undefined) ?? (typeof args.name === "string" ? await resolve(args.name) : undefined);
        if (!doc) return { isError: true, content: [{ type: "text", text: "give either `name` or `doc`" }] };
        const [shot] = await screenshotDoc(doc, { ...DEFAULTS, presentation: doc.kind === "slides" ? { index: Number(args.slide ?? 1) - 1, view: (args.view ?? "normal") as "normal" | "present" | "presenter" } : undefined, widths: parseWidths(args.width ?? DEFAULTS.widths[0]), dark: args.dark === true, system: typeof args.system === "string" ? args.system : undefined, noSandbox: process.env.KAGES_CHROME_NO_SANDBOX === "1" });
        const text = `${shot.width}×${shot.height}px · ${shot.metrics.blocks} blocks · ${shot.issues.length ? shot.issues.length + " finding(s):\n- " + shot.issues.join("\n- ") : "no problems found"}`;
        return { content: [{ type: "image", data: shot.png.toString("base64"), mimeType: "image/png" }, { type: "text", text }] };
      } catch (e) {
        return { isError: true, content: [{ type: "text", text: `render_kage failed: ${(e as Error).message}` }] };
      }
    },
  };
}
