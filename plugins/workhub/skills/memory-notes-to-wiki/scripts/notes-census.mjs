#!/usr/bin/env node
// notes-census — count the notes left in a vault's memory/notes/ by project.
//
// usage: node notes-census.mjs [--vault <dir>] [--project <slug>] [--json]
//   no --project  one line per project: count, then (archived) / (no folder),
//                 then the notes whose clues disagree, to be checked by hand
//   --project     the files assigned to that project, one per line
//   --json        every note as { file, project, state, via, date, type, warning }
//
// A note's project is read from its content first, its file name last:
//   1. frontmatter `project:`
//   2. the project of the task it names (`task:`, else the first T-NNNN in its
//      file name, else in its body)
//   3. a project slug or README `alias` in its title or file name, else the
//      only one named in its body
//   4. the `NNNN-` its file name or title starts with, matched to a project
//      folder's number. Numbers were reassigned over time, so this is the
//      weakest clue and is flagged whenever it is the only one.
// When clues 1-3 name different projects, the first one wins and the note gets
// a warning. A note with no clue at all is `(none)`.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";

const frontmatter = (text) => (text.match(/^---\r?\n([\s\S]*?)\r?\n---/) ?? [])[1] ?? "";
const field = (fm, key) => {
  const m = fm.match(new RegExp(`^${key}:[ \\t]*(.*)$`, "m"));
  return m ? m[1].trim().replace(/^["']|["']$/g, "") : "";
};

function projectFolders(vault) {
  const folders = [];
  for (const [dir, state] of [["projects", "active"], ["archive/projects", "archived"]]) {
    const root = join(vault, dir);
    if (!existsSync(root)) continue;
    for (const entry of readdirSync(root, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const m = entry.name.match(/^(\d{4})-(.+)$/);
      const readme = join(root, entry.name, "README.md");
      const alias = existsSync(readme) ? field(frontmatter(readFileSync(readme, "utf8")), "alias") : "";
      folders.push({ number: m?.[1] ?? "", slug: m ? m[2] : entry.name, alias, state });
    }
  }
  return folders;
}

function taskProjects(vault) {
  const index = join(vault, "_ai/index/tasks.json");
  const map = new Map();
  if (existsSync(index)) {
    for (const t of JSON.parse(readFileSync(index, "utf8"))) map.set(t.id, t.project ?? "");
    return map;
  }
  for (const dir of ["tasks", "tasks/archive"]) {
    const root = join(vault, dir);
    if (!existsSync(root)) continue;
    for (const f of readdirSync(root)) {
      if (!f.endsWith(".md")) continue;
      const fm = frontmatter(readFileSync(join(root, f), "utf8"));
      const id = field(fm, "id");
      if (id) map.set(id, field(fm, "project"));
    }
  }
  return map;
}

// Hyphens, underscores and spaces all separate words in names and titles.
const words = (s) => s.toLowerCase().replace(/[-_\s]+/g, " ");
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Slugs of the projects whose slug or alias appears in `text` as whole words. */
function mentioned(text, folders) {
  const haystack = words(text);
  const hits = new Set();
  for (const f of folders) {
    for (const name of [f.slug, f.alias]) {
      if (!name) continue;
      const re = new RegExp(`(^|[^\\p{L}\\p{N}])${escape(words(name))}($|[^\\p{L}\\p{N}])`, "u");
      if (re.test(haystack)) hits.add(f.slug);
    }
  }
  // "app tools" also contains "app": keep only the longest of nested names.
  return [...hits].filter((s) => ![...hits].some((o) => o !== s && words(o).includes(words(s))));
}

export function census(vault) {
  const dir = join(vault, "memory/notes");
  if (!existsSync(dir)) return [];
  const folders = projectFolders(vault);
  const tasks = taskProjects(vault);
  const state = (slug) => folders.find((f) => f.slug === slug)?.state ?? "no-folder";
  const notes = [];
  for (const file of readdirSync(dir).sort()) {
    if (!file.endsWith(".md")) continue;
    const text = readFileSync(join(dir, file), "utf8");
    const fm = frontmatter(text);
    const body = fm ? text.slice(text.indexOf(fm) + fm.length) : text;
    const name = file.replace(/\.md$/, "");
    const title = field(fm, "title");

    const clues = [];
    const fmProject = field(fm, "project");
    if (fmProject) clues.push([fmProject, "frontmatter"]);
    const id =
      field(fm, "task").match(/T-\d+/)?.[0] ?? name.match(/T-\d+/i)?.[0]?.toUpperCase() ?? body.match(/T-\d+/)?.[0];
    if (id && tasks.get(id)) clues.push([tasks.get(id), `task ${id}`]);
    const named = mentioned(`${title.replace(/^\d{4}-/, "")} ${name.replace(/^\d{4}-/, "")}`, folders);
    if (named.length === 1) clues.push([named[0], "name"]);
    if (named.length === 0) {
      const inBody = mentioned(body, folders);
      if (inBody.length === 1) clues.push([inBody[0], "body"]);
    }

    let [project, via] = clues[0] ?? ["", ""];
    const warnings = [];
    if (clues.some(([p]) => p !== project))
      warnings.push(`clues disagree: ${clues.map(([p, v]) => `${v} → ${p}`).join(", ")}`);
    if (named.length > 1) warnings.push(`name mentions several projects: ${named.join(", ")}`);
    if (!project) {
      const number = (name.match(/^(\d{4})-/) ?? title.match(/^(\d{4})-/) ?? [])[1];
      const byNumber = number && folders.find((f) => f.number === number);
      if (byNumber) {
        [project, via] = [byNumber.slug, "number"];
        warnings.push(`only the file number ${number} places it; check the content`);
      }
    }
    notes.push({
      file,
      project: project || "(none)",
      state: project ? state(project) : "none",
      via,
      date: field(fm, "decided") || field(fm, "created"),
      type: field(fm, "type"),
      warning: warnings.join("; "),
    });
  }
  return notes;
}

function main() {
  const { values } = parseArgs({
    options: { vault: { type: "string" }, project: { type: "string" }, json: { type: "boolean" } },
  });
  const vault = resolve(values.vault ?? process.env.WORKHUB_VAULT ?? process.cwd());
  const notes = census(vault);
  if (values.json) {
    console.log(JSON.stringify(notes, null, 2));
    return;
  }
  if (values.project) {
    for (const n of notes.filter((n) => n.project === values.project))
      console.log(n.warning ? `${n.file}  ! ${n.warning}` : n.file);
    return;
  }
  const counts = new Map();
  for (const n of notes) counts.set(n.project, (counts.get(n.project) ?? 0) + 1);
  console.log(`${notes.length} note(s) in memory/notes/`);
  for (const [project, count] of [...counts].sort((a, b) => b[1] - a[1])) {
    const s = notes.find((n) => n.project === project).state;
    const mark = s === "archived" ? " (archived)" : s === "no-folder" ? " (no folder)" : "";
    console.log(`${String(count).padStart(5)}  ${project}${mark}`);
  }
  const flagged = notes.filter((n) => n.warning);
  if (flagged.length) {
    console.log(`\n${flagged.length} note(s) to check by hand:`);
    for (const n of flagged) console.log(`  ${n.file} [${n.project}] ! ${n.warning}`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
