// The home screen's one filter control. The library model still speaks in
// scope + repo (and old links carry ?scope= and ?repo=), so this is only the
// translation between that query and a single select value: "all", "pinned" or
// "project:<name>". Kept pure so the mapping is tested under node --test.

export interface FilterOption { value: string; label: string }
interface ScopeQuery { scope: string; repo: string }
/** What a choice writes: only the two scopes the control can mean, so it type-checks as a library-model Query patch. */
export interface FilterPatch { scope: "auto" | "pinned"; repo: string }

const PROJECT = "project:";
// Same rule as library-model's parseQuery: a value it would reject must not reach the URL.
const PROJECT_NAME = /^[a-z0-9][a-z0-9-]{0,63}$/;

/** All and Pinned always; a project only exists as a choice when the workspace has one,
 *  so a workspace without projects never sees the concept. */
export function filterOptions(projects: readonly string[]): FilterOption[] {
  const named = [...new Set(projects)].sort((a, b) => a.localeCompare(b)).map((p) => ({ value: PROJECT + p, label: p }));
  return [{ value: "all", label: "All" }, { value: "pinned", label: "Pinned" }, ...named];
}

/** The query patch for a choice. Each choice clears the other half (picking a project
 *  drops Pinned and vice versa), and anything unrecognised falls back to All. */
export function filterPatch(value: string): FilterPatch {
  if (value === "pinned") return { scope: "pinned", repo: "" };
  const repo = value.startsWith(PROJECT) ? value.slice(PROJECT.length) : "";
  return { scope: "auto", repo: PROJECT_NAME.test(repo) ? repo : "" };
}

/** The choice a query shows as. "mine" and "all" both read as All: the model treats them the same. */
export function filterValue(q: ScopeQuery): string {
  if (q.repo) return PROJECT + q.repo;
  return q.scope === "pinned" ? "pinned" : "all";
}
