/**
 * 003 — `memory/` moves to the wiki layout (B-032).
 *
 * `memory/notes/` + `memory/episodes/` become `memory/wiki/` + `memory/sources/`.
 * Only the mechanical part is here: make the two new folders and move the
 * checkpoints out of the way. Folding the notes into wiki pages takes
 * judgement, so `memory/notes/` stays where it is for an agent to consolidate
 * with the owner.
 *
 * `episodes/` is moved as a whole folder, so that its absence is what says the
 * migration ran — both here and in the app's notice. A later move of the folder
 * (an older plugin wrote a checkpoint again) goes file by file into the archive.
 */
import { existsSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";

const episodesDir = (vault) => join(vault, "memory", "episodes");
const archiveDir = (vault) => join(vault, "archive", "memory-episodes");

/** Files under a folder, relative to it. `.gitkeep` is not anyone's data. */
function filesUnder(root) {
  if (!existsSync(root)) return [];
  return readdirSync(root, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile() && entry.name !== ".gitkeep")
    .map((entry) => relative(root, join(entry.parentPath, entry.name)));
}

function pendingNotes(vault) {
  return filesUnder(join(vault, "memory", "notes")).filter(
    (name) => name.endsWith(".md") && !name.endsWith("README.md"),
  ).length;
}

export default {
  id: "003",
  title: "memory/notes + episodes → memory/wiki + sources",
  since: "workhub plugin 0.59.0",

  why: [
    "What agents know now lives in a wiki: topic pages in `memory/wiki/`, found",
    "by grep and updated as work finishes, with originals in `memory/sources/`.",
    "This makes those two folders and moves the session checkpoints in",
    "`memory/episodes/` to `archive/memory-episodes/`. `memory/notes/` is left in",
    "place: turning its notes into pages is a judgement, made later.",
  ].join("\n"),

  detect(vault) {
    if (!existsSync(join(vault, "memory"))) {
      return { needed: false, reason: "no memory/ folder — run migration 001 first if profile/ is there", steps: [] };
    }

    const steps = [];
    const reasons = [];
    for (const name of ["wiki", "sources"]) {
      if (existsSync(join(vault, "memory", name))) continue;
      reasons.push(`memory/${name}/ is missing`);
      steps.push({ kind: "mkdir", path: join(vault, "memory", name) });
      if (name === "sources") {
        steps.push({ kind: "write", path: join(vault, "memory", name, ".gitkeep"), content: "" });
      }
    }

    const files = filesUnder(episodesDir(vault));
    if (existsSync(episodesDir(vault)) && !existsSync(archiveDir(vault))) {
      reasons.push(`memory/episodes/ is still there (${files.length} checkpoint(s))`);
      steps.push({ kind: "move", from: episodesDir(vault), to: archiveDir(vault) });
    } else if (files.length) {
      reasons.push(`${files.length} checkpoint(s) back in memory/episodes/`);
      steps.push(
        ...files.map((file) => ({
          kind: "move",
          from: join(episodesDir(vault), file),
          to: join(archiveDir(vault), file),
        })),
      );
    }

    if (!steps.length) {
      return { needed: false, reason: "this vault is already on the wiki layout", steps };
    }

    const notes = pendingNotes(vault);
    return {
      needed: true,
      reason: reasons.join("; "),
      steps,
      left: notes
        ? [`memory/notes/ — ${notes} note(s) waiting to be folded into wiki pages with /memory-notes-to-wiki; nothing reads them as notes any more`]
        : [],
    };
  },

  verify(vault) {
    return [
      `${filesUnder(archiveDir(vault)).length} checkpoint(s) in archive/memory-episodes/`,
      `${pendingNotes(vault)} note(s) in memory/notes/ waiting to be folded into the wiki (/memory-notes-to-wiki)`,
      existsSync(join(vault, "memory", "wiki", "SCHEMA.md"))
        ? "memory/wiki/SCHEMA.md is there"
        : "memory/wiki/SCHEMA.md is missing — apply the app's vault template update to get it",
    ];
  },
};
