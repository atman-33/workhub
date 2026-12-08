#!/usr/bin/env node
// notes-census — count the notes left in a vault's memory/notes/ by project.
//
// usage: node notes-census.mjs [--vault <dir>] [--project <slug>] [--json]
//   no --project  one line per project: count, then (archived) / (no folder)
//   --project     the files assigned to that project, one per line
//   --json        every note as { file, project, state, via, date, type }
//
// A note's project is the first of: its frontmatter `project:`, the
// `NNNN-<slug>` its file name or title starts with, the project of the task it
// names (`task:`, or the first T-NNNN in its name or body). A note with none of
// those is `(none)`: cross-project, or to be read and placed by hand.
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
    for (const name of readdirSync(root, { withFileTypes: true })) {
      if (!name.isDirectory()) continue;
      const m = name.name.match(/^(\d{4})-(.+)$/);
      folders.push({ number: m?.[1] ?? "", slug: m ? m[2] : name.name, state });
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

/** Match `NNNN-<rest>` against the project folders: slug first, then number. */
function byPrefix(text, folders) {
  const m = text.match(/^(\d{4})-(.+)$/);
  if (!m) return null;
  const slug = folders
    .filter((f) => m[2] === f.slug || m[2].startsWith(`${f.slug}-`) || m[2].startsWith(`${f.slug}/`))
    .sort((a, b) => b.slug.length - a.slug.length)[0];
  return slug ?? folders.find((f) => f.number === m[1]) ?? null;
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
    const date = field(fm, "decided") || field(fm, "created");
    const type = field(fm, "type");
    let project = field(fm, "project");
    let via = project ? "frontmatter" : "";
    if (!project) {
      const hit = byPrefix(file.replace(/\.md$/, ""), folders) ?? byPrefix(field(fm, "title"), folders);
      if (hit) [project, via] = [hit.slug, "name"];
    }
    if (!project) {
      const id =
        field(fm, "task").match(/T-\d+/)?.[0] ?? file.match(/T-\d+/i)?.[0]?.toUpperCase() ?? text.match(/T-\d+/)?.[0];
      if (id && tasks.get(id)) [project, via] = [tasks.get(id), `task ${id}`];
    }
    notes.push({ file, project: project || "(none)", state: project ? state(project) : "none", via, date, type });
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
    for (const n of notes.filter((n) => n.project === values.project)) console.log(n.file);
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
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
