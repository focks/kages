"use client";

// The project link (/r/<uuid>): one address that lists every link-shared Kage in
// a project. It lives inside the Share control's Embed tab, never as its own
// panel. Sharing every Kage at once is an explicit button, never a side effect of
// creating the link, because the person clicking is deciding who sees what.

import { useEffect, useState } from "react";
import { Check, Link as LinkIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { op } from "@/components/dashboard/kage-ui";

type Share = { shared: boolean; uuid?: string; path?: string };

export function ProjectLink({ repo, onChanged }: { repo: string; onChanged?: () => void | Promise<void> }) {
  const [share, setShare] = useState<Share | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const url = share?.path && typeof window !== "undefined" ? `${window.location.origin}${share.path}` : "";

  useEffect(() => {
    let live = true;
    setShare(null); setCopied(false);
    op<Share>("get_repo_share", { repo }).then((s) => { if (live) setShare(s); }).catch((e) => { if (live) toast.error(String((e as Error).message)); });
    return () => { live = false; };
  }, [repo]);

  async function turnOn(all: boolean) {
    // Sharing every Kage widens many audiences at once from a per-Kage control, so it asks first.
    if (all && !window.confirm(`Share every live Kage in “${repo}” with “Anyone with the link”? Invalid ones are skipped.`)) return;
    setBusy(true);
    try {
      const r = await op<{ uuid: string; path: string; published: string[]; skipped: Array<{ name: string }> }>("share_repo", { repo, ...(all ? { publish_all: true } : {}) });
      setShare({ shared: true, ...r });
      if (all) {
        toast.success(`Shared ${r.published.length} Kage${r.published.length === 1 ? "" : "s"} with a link${r.skipped.length ? `; ${r.skipped.length} skipped (invalid)` : ""}`);
        await onChanged?.();
      }
    } catch (e) { toast.error(String((e as Error).message)); } finally { setBusy(false); }
  }
  async function turnOff() {
    setBusy(true);
    try { await op("unshare_repo", { repo }); setShare({ shared: false }); toast.success("Project link turned off"); }
    catch (e) { toast.error(String((e as Error).message)); } finally { setBusy(false); }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1500); }
    catch { toast.error("Couldn’t copy — select the link and copy it"); }
  }

  return (
    <section aria-labelledby="project-link-head" className="space-y-2">
      <h3 id="project-link-head" className="text-sm font-medium">Project link <span className="font-mono text-xs font-normal text-muted-foreground">{repo}</span></h3>
      <p className="text-xs text-muted-foreground">One link that lists every Kage in this project shared with “Anyone with the link” or “Public”. Private ones stay hidden.</p>
      {share === null && <p className="text-xs text-muted-foreground">Loading…</p>}
      {share?.shared && (
        <>
          <div className="flex gap-2">
            <Input aria-label="Project link" readOnly value={url} onFocus={(e) => e.currentTarget.select()} className="min-w-0 font-mono text-xs" />
            <Button variant="outline" onClick={() => void copy()}>{copied ? <Check /> : <LinkIcon />}Copy</Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" disabled={busy} onClick={() => void turnOn(true)}>Share every Kage in it too</Button>
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => void turnOff()}>Turn link off</Button>
          </div>
        </>
      )}
      {share && !share.shared && (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" disabled={busy} onClick={() => void turnOn(false)}>Create project link</Button>
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => void turnOn(true)}>Create and share every Kage in it</Button>
        </div>
      )}
    </section>
  );
}
