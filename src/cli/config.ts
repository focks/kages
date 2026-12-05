// The CLI's home under ~/.kages: config (including the signed-in session) and a
// small on-disk cache. Config is written 0600 since it holds auth tokens. Override
// the location with $KAGES_CONFIG_HOME (useful for tests).

import { homedir } from "node:os";
import { join } from "node:path";
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync, statSync } from "node:fs";

// Resolved lazily (not at import) so $KAGES_CONFIG_HOME can be set by tests
// after this module loads.
export const kagesHome = () => process.env.KAGES_CONFIG_HOME ?? join(homedir(), ".kages");
const configFile = () => join(kagesHome(), "config.json");
const cacheDir = () => join(kagesHome(), "cache");
const RETIRED_API = "https://app.getkages.com";

export interface Session {
  access_token: string;
  refresh_token: string;
  expires_at: number; // unix seconds
  email: string;
}

export interface CliConfig {
  apiUrl?: string;       // the deployment the CLI talks to
  supabaseUrl?: string;
  anonKey?: string;
  session?: Session;
}

export function readConfig(): CliConfig {
  let cfg: CliConfig;
  try { cfg = JSON.parse(readFileSync(configFile(), "utf8")) as CliConfig; } catch { return {}; }
  // app.getkages.com now 308s to the apex, and fetch drops Authorization across that cross-origin redirect,
  // so a CLI signed in before the move would silently go anonymous. Read the retired host as the apex.
  return cfg.apiUrl === RETIRED_API ? { ...cfg, apiUrl: "https://getkages.com" } : cfg;
}

export function writeConfig(cfg: CliConfig): void {
  mkdirSync(kagesHome(), { recursive: true });
  writeFileSync(configFile(), JSON.stringify(cfg, null, 2) + "\n", { mode: 0o600 });
}

export function clearSession(): void {
  const cfg = readConfig();
  delete cfg.session;
  writeConfig(cfg);
}

// --- cache (best-effort; a failure never breaks a command) -----------------

function cachePath(key: string): string {
  return join(cacheDir(), key.replace(/[^a-zA-Z0-9_.-]/g, "_") + ".json");
}

/** Read a cached value if present and younger than maxAgeMs; else null. */
export function cacheGet<T>(key: string, maxAgeMs: number): T | null {
  try {
    const p = cachePath(key);
    if (Date.now() - statSync(p).mtimeMs > maxAgeMs) return null;
    return JSON.parse(readFileSync(p, "utf8")) as T;
  } catch { return null; }
}

export function cacheSet(key: string, value: unknown): void {
  try {
    mkdirSync(cacheDir(), { recursive: true });
    writeFileSync(cachePath(key), JSON.stringify(value));
  } catch { /* cache is best-effort */ }
}

export function cacheClear(): void {
  try { rmSync(cacheDir(), { recursive: true, force: true }); } catch { /* ignore */ }
}

export function configExists(): boolean { return existsSync(configFile()); }
