"use client";

// Settings → Website embedding: which websites may frame a shared Kage. It used
// to sit in every Kage's detail panel; the embed CODE now lives in the Share
// control and this policy lives here, so sharing has one place and site policy
// another. The policy is still stored per Kage (set_embed_policy, no store
// change): saving writes a new version, and because a new version starts
// Private and unlisted, a Kage that was shared is re-published at the same level
// (and re-listed if it was in the gallery) so changing its allowed sites never
// silently un-shares it.

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { op, type KageCard } from "@/components/dashboard/kage-ui";
import { publishedEmbedOrigins } from "@/store/embed-policy";
import { currentLevel, isLinkable, levelLabel, type Level } from "./share-model";
import type { KageDoc } from "@/engine/types";

export function EmbedSettings() {
  const [cards, setCards] = useState<KageCard[] | null>(null);
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const card = cards?.find((c) => c.name === name) ?? null;

  const load = useCallback(async () => {
    const all = await op<KageCard[]>("list_kages");
    const live = all.filter((c) => c.state !== "archived").sort((a, b) => a.title.localeCompare(b.title));
    setCards(live);
    return live;
  }, []);
  useEffect(() => { load().catch((e) => { setCards([]); toast.error(String((e as Error).message)); }); }, [load]);

  useEffect(() => {
    setText("");
    if (!name) return;
    let live = true;
    op<KageDoc>("get_kage", { name }).then((d) => { if (live) setText(publishedEmbedOrigins(d.meta).join("\n")); }).catch(() => {});
    return () => { live = false; };
  }, [name, card?.version]);

  async function save() {
    if (!card) return;
    setBusy(true);
    // Decide from a FRESH read, not the snapshot from page load: if the Kage was
    // narrowed or unlisted elsewhere since, re-publishing the old level would
    // widen it again. A changed version means someone edited it; stop and reload.
    let level: Level = "private", listed = false, wrote = false;
    try {
      const fresh = (await load()).find((c) => c.name === name);
      if (!fresh || fresh.version !== card.version) { toast.error("This Kage changed since you opened it. Check its origins and save again."); return; }
      level = currentLevel(fresh); listed = !!fresh.gallery;
      await op("set_embed_policy", { name, origins: text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean), baseVersion: fresh.version });
      wrote = true;
      // A new version is Private and unlisted in the store; publish_to_gallery
      // re-publishes at Public AND re-lists, so a listed Kage keeps its listing.
      if (listed) await op("publish_to_gallery", { name, baseVersion: fresh.version + 1 });
      else if (level !== "private") await op("publish_kage", { name, visibility: level });
      toast.success(level === "private" ? "Saved. It applies once you share this Kage." : `Saved; still shared as “${levelLabel(level)}”.`);
    } catch (e) {
      // The policy saved but re-sharing failed: the Kage is now Private. Say so
      // rather than leave the reader believing it is still shared.
      const msg = String((e as Error).message);
      toast.error(wrote && level !== "private" ? `Saved, but re-sharing failed, so this Kage is now Private. Share it again from the Library. (${msg})` : msg);
    } finally {
      await load().catch(() => {});
      setBusy(false);
    }
  }

  return (
    <Card id="embedding" className="space-y-4 p-5">
      <div>
        <h2 className="font-display text-base font-[650]">Website embedding</h2>
        <p className="text-sm text-muted-foreground">Choose which websites may show a Kage in an iframe. Use one exact HTTPS origin per line, such as https://example.com. An empty list blocks embedding. Copy the embed code from the Kage’s Share control.</p>
      </div>
      <div className="space-y-1.5">
        <label htmlFor="embed-kage" className="text-sm text-muted-foreground">Kage</label>
        <Select value={name} onValueChange={(v) => setName(String(v ?? ""))}>
          <SelectTrigger id="embed-kage" className="w-full" aria-label="Kage"><SelectValue>{card ? card.title : cards === null ? "Loading…" : "Choose a Kage"}</SelectValue></SelectTrigger>
          <SelectContent>{(cards ?? []).map((c) => <SelectItem key={c.name} value={c.name}>{c.title}</SelectItem>)}</SelectContent>
        </Select>
        {card && !isLinkable(currentLevel(card)) && <p className="text-xs text-muted-foreground">This Kage is {levelLabel(currentLevel(card))}; embeds only load once it’s shared with “Anyone with the link” or “Public”.</p>}
      </div>
      <label className="block space-y-1.5 text-sm text-muted-foreground">Allowed website origins
        <textarea className="block w-full rounded-md border border-input bg-background p-2 font-mono text-xs text-foreground" rows={3} value={text} disabled={!card || busy} onChange={(e) => setText(e.target.value)} />
      </label>
      <Button size="sm" variant="outline" className="self-start" disabled={!card || busy} onClick={() => void save()}>Save embed policy</Button>
    </Card>
  );
}
