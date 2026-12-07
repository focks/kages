// Files in and out of `kages designs import|export`: a Claude Artifacts design-system folder (README.md,
// tokens.json, further *.md sections) or a single tokens.json with an optional README. The engine never sees a
// path; this module turns paths into {name: content} and back, and it only ever writes plain file names into
// the chosen folder, so a file name in an export cannot climb out of it.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, existsSync } from "node:fs";
import { basename, join } from "node:path";

const PLAIN = /^[A-Za-z0-9_.-]{1,60}\.(md|json)$/i;

/** A folder → tokens.json and every top-level *.md (subfolders such as components/ are phase 2). A file → that
 *  file as tokens.json. `readme` adds or replaces README.md. */
export function readDesignFiles(path: string, readme?: string): Record<string, string> {
  if (!existsSync(path)) throw new Error(`no such file or folder: ${path}`);
  const files: Record<string, string> = {};
  if (statSync(path).isDirectory()) {
    for (const name of readdirSync(path).sort()) {
      if (!PLAIN.test(name) || !statSync(join(path, name)).isFile()) continue;
      if (name.endsWith(".json") && name !== "tokens.json") continue;
      files[name] = readFileSync(join(path, name), "utf8");
    }
    if (!files["tokens.json"]) throw new Error(`${path} has no tokens.json`);
  } else files["tokens.json"] = readFileSync(path, "utf8");
  if (readme) files["README.md"] = readFileSync(readme, "utf8");
  return files;
}

/** Write an export into `dir` (created if missing). Returns the names written. */
export function writeDesignFiles(dir: string, files: Record<string, string>): string[] {
  mkdirSync(dir, { recursive: true });
  const names = Object.keys(files).filter((n) => PLAIN.test(n) && basename(n) === n);
  for (const n of names) writeFileSync(join(dir, n), files[n]);
  return names;
}
