// The `memory/` folder, as far as this engine measures it.
//
//   memory/
//     identity/   who the owner is and how they decide; read in full, capped
//     wiki/       what agents know; searched with grep, written by skills
//     sources/    originals taken in
//
// The engine reads `identity/` to report its caps and the wiki to count which
// policy entries are still cited. It writes nothing here: pages belong to the
// `workhub` plugin's wiki skills, and the database beside the vault holds the
// verbatim conversation only.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { basename, join } from "node:path";
import { parseFrontmatter, parseNote } from "./note.mjs";

export function memoryRoot(vault) {
  return join(vault, "memory");
}

export function layerDir(vault, layer) {
  return join(memoryRoot(vault), layer);
}

/** Has this vault been given a memory folder yet? */
export function hasStore(vault) {
  return Boolean(vault) && existsSync(memoryRoot(vault));
}

/** Every note directly in a layer, parsed. Used for `identity/`, which is capped. */
export function readLayer(vault, layer) {
  const dir = layerDir(vault, layer);
  if (!existsSync(dir)) return [];
  const notes = [];
  for (const name of readdirSync(dir)) {
    if (!name.endsWith(".md") || name === "README.md") continue;
    try {
      const note = parseNote(readFileSync(join(dir, name), "utf8"));
      notes.push({ ...note, slug: basename(name, ".md") });
    } catch {
      // An unreadable note is reported by `doctor`, not thrown from a read.
    }
  }
  return notes;
}

/** Markdown files under a folder, at any depth. */
function markdownUnder(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return markdownUnder(path);
    return entry.name.endsWith(".md") && entry.name !== "README.md" ? [path] : [];
  });
}

/** The wiki: `memory/wiki/` and every project's `design/`. */
export function wikiPages(vault) {
  const projects = join(vault, "projects");
  const designs = existsSync(projects)
    ? readdirSync(projects).flatMap((name) => markdownUnder(join(projects, name, "design")))
    : [];
  const wiki = markdownUnder(layerDir(vault, "wiki")).filter(
    (path) => !["SCHEMA.md", "log.md"].includes(basename(path)),
  );
  return [...wiki, ...designs];
}

/**
 * Caps, measured. Identity is read in full on every session, so its size is
 * not a matter of taste — a note nobody can read in one pass stops being read.
 *
 * Reported, never enforced: which rule survives a merge is the owner's call,
 * and dropping one automatically is exactly the kind of silent edit this
 * design exists to avoid.
 */
export const CAPS = {
  identityNoteLines: 120,
  identityNotes: 8,
  // The decision policy's own limit, and the only one it has: a count of its
  // entries across every section, not lines and not a quota per section. A
  // per-section quota makes a rule's home depend on which box has room rather
  // than on what the rule is; a line count lets the entries grow while the
  // prose around them shrinks. The number is not a measured optimum — it is
  // the point at which the owner is asked to consolidate (T-0458). It is
  // provisional: nothing measured 50 as better than 40, so it is revisited
  // against the citation data once `axes` has a full window (2026-12-29).
  policyEntries: 50,
  policyEntryLines: 3,
};

/**
 * How long an axis may go uncited before `axes` reports it as a candidate for
 * moving out of the policy. Measured from `axes_since` in the policy's
 * frontmatter, so nothing is reported before a full window of citations exists.
 */
export const AXIS_UNUSED_DAYS = 90;

/**
 * The decision policy as entries: one top-level `- ` or `1. ` item each, from
 * every `## ` section, continuation lines included. `id` is the `P-NN` the
 * entry opens with, or null — it is how a recommendation or a history line
 * cites the axis it stood on (T-0458).
 */
export function policyEntries(policyText) {
  const entries = [];
  let section = null;
  // A continuation line must follow its entry directly: a blank line ends it,
  // so an indented `<!-- e.g. -->` example further down is not counted as one.
  let open = false;
  for (const line of policyText.split(/\r?\n/)) {
    const heading = /^##\s+(.*?)\s*$/.exec(line);
    if (heading) {
      section = heading[1];
      open = false;
      continue;
    }
    if (section === null) continue;
    if (/^(?:-|\d+\.)\s/.test(line)) {
      const id = /^(?:-|\d+\.)\s+(P-\d+)\b/.exec(line)?.[1] ?? null;
      entries.push({ section, id, lines: [line] });
      open = true;
    } else if (open && /^\s+\S/.test(line)) {
      entries[entries.length - 1].lines.push(line);
    } else {
      open = false;
    }
  }
  return entries;
}

// A case written into the policy instead of into the wiki: a dated line that
// names a task, or one that carries the `(from: …)` of the old decision log.
const CASE_LINE = /^- \d{4}-\d{2}-\d{2} .*\bT-\d{4}\b|\(from:/;

function policyFindings(vault) {
  const path = join(layerDir(vault, "identity"), "decision-policy.md");
  if (!existsSync(path)) return [];
  const text = readFileSync(path, "utf8");
  const findings = [];

  const entries = policyEntries(text);
  if (entries.length > CAPS.policyEntries) {
    findings.push({
      cap: "policy entries",
      detail: `${entries.length} entries (cap ${CAPS.policyEntries})`,
      fix: "a new entry arrives by merging two or dropping one — which survives is the owner's call",
    });
  }
  for (const entry of entries) {
    if (entry.lines.length > CAPS.policyEntryLines) {
      findings.push({
        cap: `policy entry ${entry.id ?? "(no id)"}`,
        detail: `${entry.lines.length} lines (cap ${CAPS.policyEntryLines}): ${entry.lines[0].slice(0, 40)}…`,
        fix: "state the axis, not the case — the case belongs on a wiki page",
      });
    }
  }
  const seen = new Set();
  const unlabelled = entries.filter((e) => e.id === null).length;
  const duplicated = entries.filter((e) => e.id && (seen.has(e.id) || !seen.add(e.id))).map((e) => e.id);
  if (unlabelled || duplicated.length) {
    findings.push({
      cap: "policy ids",
      detail: [
        unlabelled ? `${unlabelled} without a P-NN id` : "",
        duplicated.length ? `duplicated: ${duplicated.join(", ")}` : "",
      ]
        .filter(Boolean)
        .join("; "),
      fix: "give each entry the next unused P-NN, never reuse or renumber one — it is how the axis is cited",
    });
  }

  const cases = text.split(/\r?\n/).filter((line) => CASE_LINE.test(line));
  if (cases.length) {
    findings.push({
      cap: "policy cases",
      detail: `${cases.length} line(s) read as individual cases: ${cases[0].slice(0, 40)}…`,
      fix: "move each case to a `## History` line on a wiki page — the policy holds axes only",
    });
  }
  return findings;
}

export function capFindings(vault) {
  const findings = [];
  if (!hasStore(vault)) return findings;

  findings.push(...policyFindings(vault));

  const identity = readLayer(vault, "identity");
  if (identity.length > CAPS.identityNotes) {
    findings.push({
      cap: "identity notes",
      detail: `${identity.length} notes (cap ${CAPS.identityNotes})`,
      fix: "merge two, or move one to a wiki page — identity is read in full every session",
    });
  }
  for (const note of identity) {
    // The policy is capped by its entry count, not by its length.
    if (note.slug === "decision-policy") continue;
    const lines = note.body.split(/\r?\n/).length;
    if (lines > CAPS.identityNoteLines) {
      findings.push({
        cap: `identity/${note.slug}`,
        detail: `${lines} lines (cap ${CAPS.identityNoteLines})`,
        fix: "split the cases out onto wiki pages and keep only the axes here",
      });
    }
  }

  return findings;
}

const DAY_MS = 86400000;

/**
 * The `P-NN` ids a file cites since `from`. A line that opens with a date (a
 * `## History` line) is dated by itself; anything else by the note's own date
 * field, or the file's mtime.
 */
function citationsSince(path, from) {
  const text = readFileSync(path, "utf8");
  const { frontmatter } = parseFrontmatter(text);
  let fileDate = statSync(path).mtimeMs;
  for (const key of ["decided", "updated", "created"]) {
    const t = Date.parse(String(frontmatter[key] ?? ""));
    if (!Number.isNaN(t)) {
      fileDate = t;
      break;
    }
  }
  const ids = new Set();
  for (const line of text.split(/\r?\n/)) {
    const dated = Date.parse(/^\s*- (\d{4}-\d{2}-\d{2})\b/.exec(line)?.[1] ?? "");
    if ((Number.isNaN(dated) ? fileDate : dated) < from) continue;
    for (const id of line.match(/\bP-\d+\b/g) ?? []) ids.add(id);
  }
  return ids;
}

/**
 * Which policy entries have been cited lately (T-0458).
 *
 * A cap is a number nobody measured; use is a measurement. An axis that no
 * recommendation, decision or question has stood on for a season is one the
 * owner can move out of the policy. `## Always ask` is left out on purpose: a
 * safety entry is rarely reached exactly because it works.
 *
 * Citations are `P-NN` in the wiki and `_ai/comms/`, counted once per file.
 * Nothing is reported until `axes_since` is a full window old, or an empty
 * record would read as "nothing is used".
 *
 * @returns {{status: "off"}
 *   | {status: "collecting", since: string, remaining: number}
 *   | {status: "ready", days: number, unused: object[], cited: Record<string, number>}}
 */
export function axisUsage(vault, { now = Date.now(), days = AXIS_UNUSED_DAYS } = {}) {
  const path = join(layerDir(vault, "identity"), "decision-policy.md");
  if (!existsSync(path)) return { status: "off" };
  const text = readFileSync(path, "utf8");
  const { frontmatter } = parseFrontmatter(text);
  const since = Date.parse(String(frontmatter.axes_since ?? ""));
  if (Number.isNaN(since)) return { status: "off" };

  const elapsed = Math.floor((now - since) / DAY_MS);
  if (elapsed < days) {
    return { status: "collecting", since: String(frontmatter.axes_since), remaining: days - elapsed };
  }

  const cited = {};
  for (const file of [...wikiPages(vault), ...markdownUnder(join(vault, "_ai", "comms"))]) {
    for (const id of citationsSince(file, now - days * DAY_MS)) cited[id] = (cited[id] ?? 0) + 1;
  }

  const unused = policyEntries(text)
    .filter((e) => e.id && e.section !== "Always ask" && !cited[e.id])
    .map((e) => ({
      id: e.id,
      section: e.section,
      head: e.lines[0].replace(/^(?:-|\d+\.)\s+P-\d+\s*/, "").slice(0, 60),
    }));
  return { status: "ready", days, unused, cited };
}
