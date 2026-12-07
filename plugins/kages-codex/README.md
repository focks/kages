# Kages for Codex

Version 0.2.0. The Kages MCP server (`https://getkages.com/api/mcp`). Skills: `kages` (start here: sign-in, systems, authoring rules, catalog and examples), `kages-design`, `kages-design-systems` (build a brand design system from a codebase), `kages-visuals`, `kages-page-forms` (report, answer page, research brief, decision guide, field guide, slide deck), `kages-convert` (Markdown, data, documents, webpages) and `kages-review`.

Without local files, retrieve any skill through get_authoring_guide with its name (and a path for one of its references).

## Install

Complete https://getkages.com/onboarding. Browser/CLI login does not authenticate this HTTP MCP endpoint; configure its Bearer credential or use signed-in stdio. Verify get_setup from the agent, then get_context and get_authoring_guide.

```
codex plugin marketplace add focks/kages
```

Then install **Kages** from the plugin directory in Codex. The repository's `.agents/plugins/marketplace.json` lists it.

## First-time setup

Open https://getkages.com/onboarding. Browser login, CLI login and an HTTP MCP credential are separate. The plugin’s HTTP connection is anonymous until its Bearer credential is configured. For managed token refresh use signed-in stdio instead. From the agent call `get_setup` to verify its actual workspace, then `get_context` for the authoring skill. `get_authoring_guide` retrieves references as a tool; MCP prompts need not be supported.

## Access level

The endpoint is **anonymous** by default: read public Kages and try the tools against the demo workspace. To act on your own workspace use the CLI: `kages auth login`, then `codex mcp add kages -- kages mcp`.

Generated from the Kages sources with `npm run build:plugins`; do not edit by hand.
