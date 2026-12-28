// Prunes stale hashed Cargo artifacts that stable Cargo never collects.
//
// Every source change gives the `workhub` binary and its build script a new
// fingerprint hash, so Cargo writes fresh `deps/workhub-<hash>.exe` files and
// `build/workhub-<hash>/` directories and leaves the old ones behind. On this
// repo that grew `src-tauri/target` past 30 GiB while the sources stayed a
// few MB. Stable Cargo has no garbage collection for these files (the
// `-Z gc` collector is nightly-only), so they accumulate until someone
// notices the disk is gone.
//
// This script keeps only the newest copy of each kind, plus every dependency
// artifact, so the next build is still incremental. It only ever looks at
// `workhub`'s own hashed outputs under `src-tauri/target/{debug,release}`.
//
// Usage:
//   node scripts/prune-target.mjs --check   # warn when stale files pile up
//   node scripts/prune-target.mjs --apply   # delete the stale files
//
// `--check` always exits 0: it is wired into the `pretauri` / `pretauri:dev`
// npm hooks so the warning shows up at the start of a normal dev session
// instead of relying on anyone remembering this file exists.

import { readdirSync, rmSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { argv, exit } from "node:process";
import { fileURLToPath } from "node:url";

/** Warn once stale (logical) bytes pass this. One rebuild strands ~0.6 GiB. */
export const WARN_BYTES = 1024 ** 3;

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const TARGET = join(ROOT, "src-tauri", "target");
const PROFILES = ["debug", "release"];
const EXE_RE = /^workhub-.+\.exe$/;
const BUILD_RE = /^workhub-.+$/;

function statOrNull(path) {
  try {
    return statSync(path);
  } catch {
    return null;
  }
}

/** Total size and newest mtime (ms) of everything under `dir`. */
function measure(dir) {
  let bytes = 0;
  let mtimeMs = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    const st = statOrNull(path);
    if (!st) continue;
    mtimeMs = Math.max(mtimeMs, st.mtimeMs);
    if (entry.isDirectory()) {
      const sub = measure(path);
      bytes += sub.bytes;
      mtimeMs = Math.max(mtimeMs, sub.mtimeMs);
    } else {
      bytes += st.size;
    }
  }
  return { bytes, mtimeMs };
}

/** All but the newest entry, newest first input assumed unsorted. */
export function staleEntries(entries) {
  const sorted = [...entries].sort((a, b) => b.mtimeMs - a.mtimeMs);
  return sorted.slice(1);
}

function scanProfile(profile) {
  const stale = [];
  const depsDir = join(TARGET, profile, "deps");
  if (statOrNull(depsDir)?.isDirectory()) {
    const exes = readdirSync(depsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && EXE_RE.test(e.name))
      .map((e) => {
        const path = join(depsDir, e.name);
        const st = statOrNull(path);
        return st ? { path, bytes: st.size, mtimeMs: st.mtimeMs } : null;
      })
      .filter(Boolean);
    stale.push(...staleEntries(exes));
  }
  const buildDir = join(TARGET, profile, "build");
  if (statOrNull(buildDir)?.isDirectory()) {
    const builds = readdirSync(buildDir, { withFileTypes: true })
      .filter((e) => e.isDirectory() && BUILD_RE.test(e.name))
      .map((e) => {
        const path = join(buildDir, e.name);
        const m = measure(path);
        return { path, bytes: m.bytes, mtimeMs: m.mtimeMs };
      });
    stale.push(...staleEntries(builds));
  }
  return stale;
}

export function scan() {
  if (!statOrNull(TARGET)?.isDirectory()) return [];
  return PROFILES.flatMap(scanProfile);
}

function gib(bytes) {
  return `${(bytes / 1024 ** 3).toFixed(2)} GiB`;
}

function isUnderTarget(path) {
  const rel = relative(TARGET, path);
  return rel !== "" && !rel.startsWith("..");
}

function main() {
  const mode = argv[2] ?? "--check";
  if (mode !== "--check" && mode !== "--apply") {
    console.error("usage: node scripts/prune-target.mjs [--check|--apply]");
    exit(2);
  }
  const stale = scan();
  const bytes = stale.reduce((sum, s) => sum + s.bytes, 0);

  if (mode === "--check") {
    if (bytes > WARN_BYTES) {
      console.warn(
        `prune-target: ${stale.length} stale Cargo artifacts (${gib(bytes)}) ` +
          `under src-tauri/target are not used by the current build.\n` +
          `Run \`npm run cleanup:target\` to delete them; the newest build ` +
          `and all dependency artifacts are kept.`,
      );
    } else {
      console.log(
        `prune-target: ${stale.length} stale artifacts (${gib(bytes)}), ` +
          `within the ${gib(WARN_BYTES)} budget.`,
      );
    }
    return; // Always exit 0 so a dev session is never blocked by the check.
  }

  let removed = 0;
  for (const entry of stale) {
    if (!isUnderTarget(entry.path)) continue;
    rmSync(entry.path, { recursive: true, force: true });
    removed += 1;
  }
  console.log(
    `prune-target: removed ${removed} stale artifacts (${gib(bytes)} logical; ` +
      `actual freed space may differ where files share blocks).`,
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
