"use client";

// One switcher for the one Kages page: your own workspace and each workspace you were invited into. The choice
// is `?ws=` in the URL (so it is a link, and Back works); op() turns it into the X-Kages-Workspace header and
// the server checks membership on every request. Renders nothing until there is something to switch to.

import { useEffect, useState } from "react";
import { Users } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { op } from "./kage-ui";

export type WorkspaceChoice = { workspace: string; role: string; inviterEmail: string };

export const workspaceLabel = (w: WorkspaceChoice) => (w.role === "owner" ? "Your workspace" : `Shared by ${w.inviterEmail || "a teammate"}`);

export function WorkspaceSwitcher({ current, onChange }: { current: string | null; onChange: (ws: string | null) => void }) {
  const [choices, setChoices] = useState<WorkspaceChoice[]>([]);
  useEffect(() => {
    let live = true;
    // Signed out or local: the op refuses, and there is nothing to switch between.
    op<WorkspaceChoice[]>("list_workspaces").then((w) => { if (live) setChoices(w); }).catch(() => { if (live) setChoices([]); });
    return () => { live = false; };
  }, []);
  if (choices.length < 2) return null;
  const own = choices.find((w) => w.role === "owner")?.workspace;
  const value = current ?? own ?? "";
  return (
    <Select value={value} onValueChange={(v) => v && onChange(v === own ? null : String(v))}>
      <SelectTrigger className="w-56" aria-label="Workspace">
        <Users aria-hidden className="size-4 text-muted-foreground" />
        <SelectValue>{workspaceLabel(choices.find((w) => w.workspace === value) ?? choices[0])}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {choices.map((w) => <SelectItem key={w.workspace} value={w.workspace}><span className="truncate" title={workspaceLabel(w)}>{workspaceLabel(w)}</span></SelectItem>)}
      </SelectContent>
    </Select>
  );
}
