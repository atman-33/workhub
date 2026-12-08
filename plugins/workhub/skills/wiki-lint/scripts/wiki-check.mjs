#!/usr/bin/env node
// Mechanical wiki checks: what can be decided without reading for meaning.
//
//   node wiki-check.mjs [--vault <dir>] [--stale-days N] [--zones] [--json]
//
// Checked pages: `memory/wiki/**` and `projects/*/design/**`. Link targets and
// inbound links are resolved across the whole vault. `--zones` also checks the
// rest of `projects/`, `knowledge/` and `archive/` for broken links and
// orphans. Read-only; exit 1 when it has findings, 0 when it has none.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SKIP_DIRS = new Set(["node_modules"]);
const SECTIONS = ["Current understanding", "History", "Related"];
// Wiki files that are not pages: the rules, the log and topic hubs.
const NOT_A_PAGE = new Set(["SCHEMA.md", "log.md", "README.md"]);

function listFiles(root, rel = "") {
  const found = [];
  for (const entry of readdirSync(join(root, rel), { withFileTypes: true })) {
    if (entry.name.startsWith(".") || SKIP_DIRS.has(entry.name)) continue;
    const path = rel ? `${rel}/${entry.name}` : entry.name;
    if (entry.isDirectory()) found.push(...listFiles(root, path));
    else found.push(path);
  }
  return found;
}

function frontmatterOf(text) {
  const match = /^﻿?---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  const fields = {};
  if (!match) return fields;
  let key = null;
  for (const line of match[1].split(/\r?\n/)) {
    const pair = /^([A-Za-z_][\w-]*):\s*(.*)$/.exec(line);
    if (pair) {
      key = pair[1];
      const value = pair[2].trim().replace(/^["']|["']$/g, "");
      if (/^\[.*\]$/.test(value)) {
        fields[key] = value
          .slice(1, -1)
          .split(",")
          .map((v) => v.trim().replace(/^["']|["']$/g, ""))
          .filter(Boolean);
      } else fields[key] = value;
      continue;
    }
    const item = /^\s*-\s+(.*)$/.exec(line);
    if (item && key) {
      if (!Array.isArray(fields[key])) fields[key] = [];
      fields[key].push(item[1].trim().replace(/^["']|["']$/g, ""));
    }
  }
  return fields;
}

/** Link targets in a note, ignoring the examples inside code. */
export function wikilinks(text) {
  const prose = text.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");
  const targets = [];
  for (const match of prose.matchAll(/\[\[([^\]\n]+)\]\]/g)) {
    // `\|` is how a table cell writes the alias separator.
    const target = match[1].split(/\\?\|/)[0].split("#")[0].trim();
    if (target) targets.push(target);
  }
  return targets;
}

const isWiki = (path) => path.startsWith("memory/wiki/");
const isDesign = (path) => /^projects\/[^/]+\/design\//.test(path);
const isZone = (path) => /^(projects|knowledge|archive)\//.test(path);

export function checkWiki(vault, { staleDays = 180, zones = false, now = Date.now() } = {}) {
  const files = listFiles(vault);
  const notes = new Map();
  for (const path of files) {
    if (!path.toLowerCase().endsWith(".md")) continue;
    const text = readFileSync(join(vault, path), "utf8");
    notes.set(path, { text, fields: frontmatterOf(text), links: wikilinks(text) });
  }

  // Name -> files: how Obsidian resolves `[[name]]`, path suffix included.
  const names = new Map();
  const add = (key, path) => {
    const k = key.toLowerCase();
    if (!names.has(k)) names.set(k, new Set());
    names.get(k).add(path);
  };
  for (const path of files) {
    const parts = path.split("/");
    for (let i = 0; i < parts.length; i++) {
      const tail = parts.slice(i).join("/");
      add(tail, path);
      if (tail.toLowerCase().endsWith(".md")) add(tail.slice(0, -3), path);
    }
  }
  for (const [path, note] of notes) {
    for (const alias of [note.fields.aliases ?? []].flat()) if (alias) add(String(alias), path);
  }
  const targetsOf = (link) => names.get(link.replace(/^(\.\.?\/)+/, "").toLowerCase());

  const inbound = new Set();
  for (const [path, note] of notes) {
    // The log names every page it touched, so it does not make one reachable.
    if (path === "memory/wiki/log.md") continue;
    for (const link of note.links) {
      for (const target of targetsOf(link) ?? []) if (target !== path) inbound.add(target);
    }
  }

  const findings = [];
  const report = (issue, path, detail = "") => findings.push({ issue, path, detail });
  const slugs = new Map();

  for (const [path, note] of notes) {
    const wiki = isWiki(path);
    const zone = !wiki && !isDesign(path) && zones && isZone(path);
    if (!wiki && !isDesign(path) && !zone) continue;
    const name = basename(path);
    if (name === "log.md" || name === "SCHEMA.md") continue;

    for (const link of new Set(note.links)) {
      if (!targetsOf(link)) report("BROKEN_LINK", path, `[[${link}]]`);
    }
    if (NOT_A_PAGE.has(name) || name === "_index.md") continue;

    // A note in a zone is found by its tags too, so only an untagged one is lost.
    if (zone) {
      if (!inbound.has(path) && ![note.fields.tags ?? []].flat().filter(Boolean).length) report("ORPHAN", path);
      continue;
    }

    const outbound = note.links.some((link) => [...(targetsOf(link) ?? [])].some((t) => t !== path));
    if (!inbound.has(path) && !outbound) report("ORPHAN", path);
    if (!wiki) continue;

    const { fields, text } = note;
    if (!fields.summary) report("MISSING_SUMMARY", path);
    if (![fields.tags ?? []].flat().filter(Boolean).length) report("MISSING_TAGS", path);
    for (const section of SECTIONS) {
      if (!new RegExp(`^## ${section}\\s*$`, "m").test(text)) report("MISSING_SECTION", path, `## ${section}`);
    }
    const updated = Date.parse(String(fields.updated ?? ""));
    if (!Number.isNaN(updated) && now - updated > staleDays * 86400000) {
      report("STALE", path, `updated ${fields.updated}`);
    }
    const guesses = text.match(/^- .*\[hypothesis\].*$/gm);
    if (guesses) report("HYPOTHESIS", path, `${guesses.length} unverified line(s)`);

    for (const key of new Set([name.slice(0, -3), String(fields.title ?? "")])) {
      if (!key) continue;
      const k = key.toLowerCase();
      if (!slugs.has(k)) slugs.set(k, new Set());
      slugs.get(k).add(path);
    }
  }

  const reported = new Set();
  for (const [key, paths] of slugs) {
    if (paths.size < 2) continue;
    const list = [...paths].sort().join(", ");
    if (reported.has(list)) continue;
    reported.add(list);
    report("DUPLICATE_NAME", list, key);
  }

  return findings;
}

function main(argv) {
  const option = (name, fallback) => {
    const i = argv.indexOf(name);
    return i === -1 ? fallback : argv[i + 1];
  };
  const vault = resolve(option("--vault", process.cwd()));
  if (!existsSync(join(vault, "memory", "wiki"))) {
    console.error(`no memory/wiki/ under ${vault} — pass --vault <dir>`);
    process.exit(2);
  }
  const findings = checkWiki(vault, {
    staleDays: Number(option("--stale-days", "180")),
    zones: argv.includes("--zones"),
  });
  if (argv.includes("--json")) console.log(JSON.stringify(findings, null, 2));
  else if (!findings.length) console.log("wiki-check: no findings");
  else {
    for (const f of findings) console.log(`${f.issue}\t${f.path}${f.detail ? `\t${f.detail}` : ""}`);
    console.log(`\nwiki-check: ${findings.length} finding(s)`);
  }
  process.exitCode = findings.length ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2));
}
