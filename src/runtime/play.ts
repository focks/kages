// A play request crosses two trust boundaries (block → frame → host), so both
// sides rebuild it from checked fields instead of forwarding the object. Only
// an 11-character YouTube id reaches the host's player URL; nothing an author
// typed is ever used as a URL there.
export type PlayRequest = { provider: "youtube"; id: string; start: number; portrait: boolean; title: string };

export function playRequest(v: unknown): PlayRequest | undefined {
  if (!v || typeof v !== "object") return undefined;
  const d = v as Record<string, unknown>;
  if (d.provider !== "youtube" || typeof d.id !== "string" || !/^[A-Za-z0-9_-]{11}$/.test(d.id)) return undefined;
  const start = typeof d.start === "number" && Number.isFinite(d.start) ? Math.max(0, Math.min(86400, Math.floor(d.start))) : 0;
  return { provider: "youtube", id: d.id, start, portrait: d.portrait === true, title: typeof d.title === "string" ? d.title.slice(0, 200) : "" };
}

// youtube-nocookie keeps the player from setting tracking cookies until the viewer presses play.
export const youtubeEmbedUrl = (r: PlayRequest) => `https://www.youtube-nocookie.com/embed/${r.id}?autoplay=1&rel=0&playsinline=1${r.start ? `&start=${r.start}` : ""}`;
