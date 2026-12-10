// The setup checklist and agent docs use the same package and order. Every
// command in the npx track must work without a globally installed executable.
import { cleanOrigin } from '../components/dashboard/kage-usage-model.ts';
import { CLI_RUN, CLI_INSTALL, CLI_PACKAGE } from '../distribution.ts';
export const NPX = CLI_RUN;
interface AgentInstructions { label: string; instruction: string; code: string }
export interface Step { agents?: AgentInstructions[]; id: string; title: string; optional?: boolean; blurb: string; code?: string; note?: string; href?: string; linkLabel?: string }
export interface Track { id: string; label: string; steps: Step[] }
export function onboardingTracks(origin: string): Track[] {
  const host = cleanOrigin(origin) || 'https://getkages.com';
  return ['cli', 'mcp'].map(track => { const run = track === 'cli' ? 'kages' : NPX; return ({ id: track, label: track === 'cli' ? 'Install the CLI' : 'Run with npx', steps: [
    { id: track+'-account-v2', title: 'Sign in with Google', blurb: 'Sign in to Kages with the account you want your agent to use. Your personal workspace is created automatically; a project is a folder inside it.', href: '/login?next=%2Fonboarding', linkLabel: 'Sign in to Kages', note: 'Browser sign-in and agent sign-in are separate. You do not need to run kages init to create a cloud workspace.' },
    ...(track === 'cli' ? [{ id: 'cli-install-v2', title: 'Install the CLI', blurb: 'Install on the machine running your agent. Authoring skills are installed separately in the next steps.', code: CLI_INSTALL, note: 'Node 18 or newer. Verify with kages --version.' }] : []),
    { id: track+'-login-v2', title: 'Sign your agent into the same account', blurb: 'Run this in your own terminal and complete the browser sign-in. The session stays on this machine and lets the agent reach your cloud workspace.', code: `${run} auth login --url ${host}`, note: 'For SSH or a remote agent, forward localhost port 52525 to the machine running the command. Never paste tokens or passwords into chat.' },
    { id: track+'-workspace-v2', title: 'Verify the cloud workspace', blurb: 'This authenticated call provisions the workspace if needed and reports its identity. Check ready:true, mode:cloud and the intended workspace before creating anything.', code: `${run} remote get_setup`, note: 'A missing workspace brief does not block creation. Tell the agent your audience, purpose and constraints; it can save confirmed context with set_brief.' },
    {
      id: track+'-connect-v2',
      title: 'Connect your agent',
      blurb: 'Choose the app you use. After adding Kages, reconnect the MCP server in that app.',
      agents: [
        { label: 'Claude Code', instruction: 'Run this in your terminal.', code: `claude mcp add kages -- ${run} mcp` },
        { label: 'Codex', instruction: 'Run this in your terminal.', code: `codex mcp add kages -- ${run} mcp` },
        {
          label: 'Cursor',
          instruction: 'Add the kages entry under mcpServers in your Cursor MCP configuration (~/.cursor/mcp.json).',
          code: JSON.stringify({ mcpServers: { kages: track === 'cli'
            ? { command: 'kages', args: ['mcp'] }
            : { command: 'npx', args: ['-y', `--package=${CLI_PACKAGE}`, 'kages', 'mcp'] },
          } }, null, 2),
        },
      ],
      note: `The local MCP server uses the agent sign-in from your terminal. Run ${run} install if your app also loads skills from disk.`,
    },
    { id: track+'-try-v2', title: 'Verify from your agent and create the first Kage', blurb: 'Paste this into your agent. Its get_setup result must name the same cloud workspace before it creates the draft.', code: 'Call get_setup and verify that you are connected to my cloud workspace. If not ready, explain the setup step and stop before creating. Then call get_context with system:core, read its authoring skill and relevant references using get_authoring_guide. Create an interactive new-hire checklist in a project called onboarding. Validate it, check its preview and interactions, then publish it with link visibility and give me the URL.', note: 'Local publishing has no hosted share URL. Use kages mcp --local only when you deliberately want offline work.' },
  ] }); });
}
