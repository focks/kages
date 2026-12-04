// The files `kages install` writes, as a pure list: path, content, and what kind of thing
// it is. Everything is generated from the same sources the packs and the plugin use, so
// an installed skill can never say something the CLI does not do. Providers without a
// verified location for a kind of file get nothing for it; the plan says so.
import { join } from "node:path";
import { shippedSkills } from "../packs/shipped-skills.ts";
import { VERSION } from "../version.ts";

export type ProviderId = "claude" | "codex";
export const SKILL_PROVIDERS: ProviderId[] = ["claude", "codex"];
export type Kind = "skill" | "agent" | "command" | "reference";
export interface Planned { path: string; content: string; kind: Kind; provider: ProviderId }

/** The installed copy carries its version, so `kages check` can tell an old install from a hand edit. */
export const stamp = (md: string): string => md.replace(/^---\n/, `---\nkages-version: ${VERSION}\n`);

export function filesFor(provider: ProviderId, scope: "project" | "global", base: { project: string; home: string }): { files: Planned[]; notes: string[] } {
  const notes: string[] = [];
  const root = scope === "global" ? base.home : base.project;
  const files: Planned[] = [];
  // Claude reads .claude/skills; Codex reads .agents/skills and gets the neutral shell wording.
  const skills = join(root, provider === "codex" ? ".agents" : ".claude", "skills");
  for (const skill of shippedSkills({ shellEscape: provider === "claude" })) for (const [path, content] of Object.entries(skill.files)) {
    files.push({ path: join(skills, skill.name, path), content: path === "SKILL.md" ? stamp(content) : content, kind: path === "SKILL.md" ? "skill" : "reference", provider });
  }
  return { files, notes };
}

/** What to run to wire the tools, per provider. Printed, never executed. */
export const MCP_ADD: Record<string, string> = { claude: "claude mcp add kages -- kages mcp", codex: "codex mcp add kages -- kages mcp" };
export const HOSTED_MCP = "https://getkages.com/api/mcp";
