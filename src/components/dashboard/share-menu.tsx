"use client";

// The one Share control. A Kage is Private until its owner picks an audience
// here; publishing, re-sharing and unpublishing are what the choice runs under
// the hood (see share-model.ts), so the lifecycle never shows up as its own menu.
// The gallery is a listing checkbox under Public, never an audience of its own.
// Embed code and the project link live in this control's Embed tab and nowhere
// else; which websites may embed is a Settings concern. Every write is the same
// REST operation any agent calls (dashboard-over-adapters).

import { useEffect, useState } from "react";
import { Check, Link as LinkIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { publishedEmbedOrigins } from "@/store/embed-policy";
import type { KageDoc } from "@/engine/types";
import { op, type KageCard } from "./kage-ui";
import { LEVELS, currentLevel, galleryPlan, isLinkable, levelLabel, levelPlan, type Level, type Step } from "./share-model";
import { ProjectLink } from "./library/project-link";
import { MembersPanel } from "./members-panel";

async function run(steps: Step[]) {
  // Sequential on purpose: each step's precondition is the previous step's result.
  for (const s of steps) await op(s.op, s.params);
}

function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try { await navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 1500); }
    catch { toast.error("Couldn’t copy — select the text and copy it"); }
  }
  return (
    <div className="flex gap-2">
      <Input aria-label={label} readOnly value={value} onFocus={(e) => e.currentTarget.select()} className="min-w-0 font-mono text-xs" />
      <Button variant="outline" onClick={() => void copy()}>{copied ? <Check /> : <LinkIcon />}Copy</Button>
    </div>
  );
}

function Access({ card, onChanged }: { card: KageCard; onChanged: () => void | Promise<void> }) {
  const [busy, setBusy] = useState(false);
  // Why a choice was refused, shown inline (a toast alone is easy to miss and not announced with the radio).
  const [note, setNote] = useState("");
  const level = currentLevel(card);
  const archived = card.state === "archived";
  const shareUrl = typeof window !== "undefined" ? `${window.location.origin}/k/${card.uuid}` : "";

  async function choose(target: Level) {
    const plan = levelPlan(card, target);
    setNote(plan.blocked ?? "");
    if (plan.blocked) return;
    if (!plan.steps.length) return;
    setBusy(true);
    try { await run(plan.steps); toast.success(`Now ${levelLabel(target)}`); await onChanged(); }
    catch (e) { toast.error(String((e as Error).message)); }
    finally { setBusy(false); }
  }
  async function list(listed: boolean) {
    const step = galleryPlan({ name: card.name, level, version: card.version }, listed);
    if (!step) return;
    setBusy(true);
    try { await run([step]); toast.success(listed ? "Listed in the gallery" : "Removed from the gallery; the link still works"); await onChanged(); }
    catch (e) { toast.error(String((e as Error).message)); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-4">
      {archived && <p role="status" className="rounded-md bg-muted px-3 py-2 text-sm">This Kage is archived. Restore it from the Library to share it.</p>}
      <fieldset disabled={busy || archived} className="space-y-1">
        <legend className="mb-2 text-sm font-medium">Who can open it</legend>
        {LEVELS.map((l) => (
          <div key={l.value} className={cn("rounded-md border border-transparent", level === l.value && "border-primary bg-primary-soft")}>
            <label className="flex cursor-pointer items-start gap-2.5 px-3 py-2">
              <input type="radio" name={`level-${card.name}`} value={l.value} checked={level === l.value} onChange={() => void choose(l.value)} className="mt-1 accent-[var(--primary)]" />
              <span className="flex flex-col">
                <span className="text-sm">{l.label}</span>
                <span className="text-xs text-muted-foreground">{l.hint}</span>
              </span>
            </label>
            {l.value === "public" && level === "public" && (
              <label className="flex cursor-pointer items-start gap-2 px-3 pb-2 pl-9 text-sm">
                <input type="checkbox" checked={!!card.gallery} onChange={(e) => void list(e.target.checked)} aria-describedby="gallery-hint" className="mt-1 accent-[var(--primary)]" />
                <span className="flex flex-col">
                  <span>List in gallery</span>
                  <span id="gallery-hint" className="text-xs text-muted-foreground">Discoverable at /gallery; signed-in readers can upvote.</span>
                </span>
              </label>
            )}
          </div>
        ))}
      </fieldset>
      {note && <p role="status" className="text-sm text-danger">{note}</p>}
      {isLinkable(level) ? (
        <div className="space-y-1.5">
          <p className="text-sm font-medium">Link</p>
          <CopyField label="Kage link" value={shareUrl} />
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">Choose “Anyone with the link” or “Public” to get a link you can send.</p>
      )}
    </div>
  );
}

function Embed({ card, onChanged }: { card: KageCard; onChanged: () => void | Promise<void> }) {
  const [origins, setOrigins] = useState<string[] | null>(null);
  useEffect(() => {
    let live = true;
    op<KageDoc>("get_kage", { name: card.name }).then((d) => { if (live) setOrigins(publishedEmbedOrigins(d.meta)); }).catch(() => { if (live) setOrigins([]); });
    return () => { live = false; };
  }, [card.name, card.version]);
  const linkable = isLinkable(currentLevel(card));
  const code = typeof window !== "undefined"
    ? `<iframe src="${window.location.origin}/embed/${encodeURIComponent(card.uuid)}" title="Kage artifact" allow="fullscreen" width="100%" height="720" loading="lazy" referrerpolicy="no-referrer"></iframe>`
    : "";
  return (
    <div className="space-y-6">
      <section aria-labelledby="embed-head" className="space-y-2">
        <h3 id="embed-head" className="text-sm font-medium">Embed code</h3>
        {!linkable ? (
          <p className="text-xs text-muted-foreground">Share it with “Anyone with the link” or “Public” first; private Kages can’t be embedded.</p>
        ) : (
          <>
            <CopyField label="Embed code" value={code} />
            <p className="text-xs text-muted-foreground">
              {origins === null ? "Checking allowed websites… " : origins.length
                ? <>Allowed on <span className="font-mono">{origins.join(", ")}</span>. </>
                : "No websites are allowed yet, so embeds are blocked. "}
              <a href="/settings#embedding" className="text-wire underline">Choose websites in Settings</a>
            </p>
          </>
        )}
      </section>
      <ProjectLink repo={card.repo} onChanged={onChanged} />
    </div>
  );
}

/** The Share control as a side sheet. The parent owns `open` so the Library tile
 *  and the detail sheet open the same control for the same Kage. */
export function ShareSheet({ card, open, onOpenChange, onChanged }: {
  card: KageCard | null; open: boolean; onOpenChange: (open: boolean) => void; onChanged: () => void | Promise<void>;
}) {
  return (
    <Sheet open={open && !!card} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-auto data-[side=right]:w-full sm:max-w-md">
        {card && (
          <>
            <SheetHeader>
              <SheetTitle>Share “{card.title}”</SheetTitle>
              <SheetDescription>Kages start private. Pick who can open this one.</SheetDescription>
            </SheetHeader>
            <Tabs defaultValue="access" className="px-4 pb-4">
              <TabsList variant="line" className="w-full justify-start gap-4 border-b">
                <TabsTrigger value="access" className="flex-none">Access</TabsTrigger>
                <TabsTrigger value="embed" className="flex-none">Embed</TabsTrigger>
                <TabsTrigger value="people" className="flex-none">People</TabsTrigger>
              </TabsList>
              <TabsContent value="access" className="mt-4"><Access card={card} onChanged={onChanged} /></TabsContent>
              <TabsContent value="embed" className="mt-4"><Embed card={card} onChanged={onChanged} /></TabsContent>
              <TabsContent value="people" className="mt-4"><MembersPanel /></TabsContent>
            </Tabs>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
