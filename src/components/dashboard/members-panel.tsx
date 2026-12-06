"use client";

// The People tab of the Share control: who else can open this workspace's Kages that are shared with
// "Workspace". The owner invites by email and gets a single-use link to send (Kages does not email it), and can
// remove a member or cancel a pending invite. Every action is the same operation an agent calls.

import { useCallback, useEffect, useState } from "react";
import { Check, Link as LinkIcon, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { op } from "./kage-ui";

type Member = { userId: string; email: string; role: string };
type Invite = { id: string; email: string; expiresAt: string };
type State = { members: Member[]; invites: Invite[] } | { error: string } | null;

export function MembersPanel() {
  const [state, setState] = useState<State>(null);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState<{ email: string; url: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    try { setState(await op<{ members: Member[]; invites: Invite[] }>("list_members")); }
    catch (e) { setState({ error: String((e as Error).message) }); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function act(fn: () => Promise<unknown>, done: string) {
    setBusy(true);
    try { await fn(); toast.success(done); await load(); }
    catch (e) { toast.error(String((e as Error).message)); }
    finally { setBusy(false); }
  }
  async function invite(e: React.FormEvent) {
    e.preventDefault();
    const to = email.trim();
    if (!to) return;
    await act(async () => {
      const r = await op<{ link: string }>("invite_member", { email: to });
      setLink({ email: to, url: r.link }); setEmail(""); setCopied(false);
    }, "Invite link ready");
  }
  async function copy() {
    if (!link) return;
    try { await navigator.clipboard.writeText(link.url); setCopied(true); } catch { toast.error("Couldn’t copy — select the link and copy it"); }
  }

  if (state && "error" in state) return <p className="text-sm text-muted-foreground">{state.error}</p>;
  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">Members can open every Kage you share with <span className="text-foreground">Workspace</span> and comment on it. Private Kages stay yours.</p>
      <form onSubmit={invite} className="flex gap-2">
        <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" aria-label="Email to invite" className="min-w-0" />
        <Button type="submit" disabled={busy || !email.trim()}>Invite</Button>
      </form>
      {link && (
        <div role="status" className="space-y-1.5 rounded-md border bg-muted/50 p-3">
          <p className="text-sm">Send this link to <span className="font-medium">{link.email}</span>. It works once, for that Google account, for 7 days.</p>
          <div className="flex gap-2">
            <Input readOnly value={link.url} aria-label="Invite link" onFocus={(e) => e.currentTarget.select()} className="min-w-0 font-mono text-xs" />
            <Button variant="outline" onClick={() => void copy()}>{copied ? <Check /> : <LinkIcon />}Copy</Button>
          </div>
        </div>
      )}
      <section aria-labelledby="members-head" className="space-y-1">
        <h3 id="members-head" className="text-sm font-medium">People with access</h3>
        {state === null ? <p className="text-sm text-muted-foreground">Loading…</p> : (
          <ul className="divide-y rounded-md border">
            <li className="flex items-center gap-2 px-3 py-2 text-sm"><span className="flex-1">You</span><span className="text-xs text-muted-foreground">Owner</span></li>
            {state.members.map((m) => (
              <li key={m.userId} className="flex items-center gap-2 px-3 py-2 text-sm">
                <span className="min-w-0 flex-1 truncate">{m.email || m.userId}</span>
                <span className="text-xs text-muted-foreground capitalize">{m.role}</span>
                <Button size="icon-sm" variant="ghost" disabled={busy} aria-label={`Remove ${m.email || m.userId}`} onClick={() => void act(() => op("remove_member", { user: m.userId }), "Removed")}><X /></Button>
              </li>
            ))}
            {state.invites.map((i) => (
              <li key={i.id} className="flex items-center gap-2 px-3 py-2 text-sm">
                <span className="min-w-0 flex-1 truncate">{i.email}</span>
                <span className="text-xs text-muted-foreground">Invited · until {new Date(i.expiresAt).toLocaleDateString()}</span>
                <Button size="icon-sm" variant="ghost" disabled={busy} aria-label={`Cancel invite for ${i.email}`} onClick={() => void act(() => op("cancel_invite", { id: i.id }), "Invite cancelled")}><X /></Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
