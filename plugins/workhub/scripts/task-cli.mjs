#!/usr/bin/env node
// task-cli — safe task-board operations for the workhub vault.
//
// Used by the task-list / task-start / task-report skills so agents don't
// hand-edit frontmatter (typo-prone) or leave `_ai/index/tasks.json` stale.
// Mirrors the parse/render rules of the app's src-tauri/src/tasks.rs: the
// body after the closing `---` is preserved byte-for-byte, and `model` /
// `order` / `archived` lines are emitted only when set.
//
// Usage:
//   node task-cli.mjs list   [--status s] [--assignee a] [--project p] [--json]
//   node task-cli.mjs create --title "..." [--project p] [--backlog B-NNN]
//                            [--assignee a]
//                                 [--priority p] [--status s] [--due d]
//                                 [--model m] [--tags a,b] [--confirm]
//                                 [--worktree] [--depends-on T-0012,T-0034]
//                                 [--body-file path] [--json]
//   node task-cli.mjs start  <id> [--force]
//   node task-cli.mjs name   <id> | [--project p] --title "..."
//   node task-cli.mjs update <id> [--status s] [--assignee a] [--project p]
//                                 [--backlog B-NNN]
//                                 [--priority p] [--model m] [--due d]
//                                 [--blocked true|false] [--blocked-note "..."]
//                                 [--depends-on T-0012,T-0034 | ""] [--force]
//   node task-cli.mjs archive <id>
//   node task-cli.mjs reorder <id> [<id> ...]
//                                 (listed tasks go to the top of their status
//                                 column in that order; ids of several
//                                 statuses may be mixed)
//   node task-cli.mjs move   <id> (--before <id> | --after <id>)
//                                 (same status only; writes one file when it can)
//   node task-cli.mjs report <id>
//   node task-cli.mjs sessions [--json]
//   (all commands accept --vault <path>; start/report accept --session <key>)
//
// Vault resolution order: --vault flag, WORKHUB_VAULT env var, the current
// directory if it looks like a vault (has tasks/ and _ai/), then
// %APPDATA%/workhub/config.json (settings.vault_path).

import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import {
  clearMarkersForTask,
  dropLegacyMarker,
  hostSessionId,
  listMarkers,
  sessionKey,
  sweepMarkers,
  writeMarker,
} from "../lib/session-marker.mjs";
import { projectLabel, sessionName, taskSessionName } from "../lib/session-name.mjs";
import { satisfiesDependency } from "../lib/task-deps.mjs";

// ---------------------------------------------------------------------
// vault resolution
// ---------------------------------------------------------------------

function isVault(dir) {
  try {
    return (
      fs.statSync(path.join(dir, "tasks")).isDirectory() &&
      fs.statSync(path.join(dir, "_ai")).isDirectory()
    );
  } catch {
    return false;
  }
}

function configPath() {
  if (process.platform === "win32" && process.env.APPDATA) {
    return path.join(process.env.APPDATA, "workhub", "config.json");
  }
  const home = process.env.HOME ?? "";
  return path.join(home, ".config", "workhub", "config.json");
}

function resolveVault(flags) {
  if (flags.vault) {
    if (!isVault(flags.vault)) fail(`--vault path is not a workhub vault: ${flags.vault}`);
    return flags.vault;
  }
  const env = process.env.WORKHUB_VAULT;
  if (env && isVault(env)) return env;
  if (isVault(process.cwd())) return process.cwd();
  try {
    const cfg = JSON.parse(fs.readFileSync(configPath(), "utf-8"));
    const p = cfg?.settings?.vault_path ?? cfg?.vault_path;
    if (p && isVault(p)) return p;
  } catch {
    /* fall through */
  }
  fail(
    "could not resolve a vault: pass --vault <path>, set WORKHUB_VAULT, run from inside a vault, or configure the workhub app",
  );
}

// ---------------------------------------------------------------------
// frontmatter parse / render (mirrors src-tauri/src/tasks.rs)
// ---------------------------------------------------------------------

function splitFrontmatter(content) {
  const lines = content.split(/(?<=\n)/);
  if ((lines[0] ?? "").replace(/[\r\n]+$/, "") !== "---") {
    throw new Error("file does not start with a frontmatter block");
  }
  let consumed = lines[0].length;
  let front = "";
  let closed = false;
  for (const line of lines.slice(1)) {
    consumed += line.length;
    if (line.replace(/[\r\n]+$/, "") === "---") {
      closed = true;
      break;
    }
    front += line;
  }
  if (!closed) throw new Error("frontmatter block is not closed");
  return { front, body: content.slice(consumed) };
}

function unquote(s) {
  const t = s.trim();
  if (
    t.length >= 2 &&
    ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'")))
  ) {
    return t.slice(1, -1);
  }
  return t;
}

// Keys this CLI knows how to render. Anything else in a task's frontmatter
// (`confirm`, `worktree`, `blocked*`, hand-added keys) is carried through
// verbatim — dropping it would silently lose task state on every write.
const KNOWN_KEYS = new Set([
  "id",
  "title",
  "status",
  "assignee",
  "project",
  "backlog",
  "priority",
  "model",
  "order",
  "due",
  "scheduled",
  "duration",
  "tags",
  "archived",
  "created",
  "updated",
  "completed",
]);

function parseFrontmatter(front) {
  const map = {};
  const extra = [];
  let tags = [];
  let inTagsBlock = false;
  let inExtraBlock = false;
  for (const rawLine of front.split("\n")) {
    const line = rawLine.replace(/\s+$/, "");
    if (inTagsBlock) {
      const trimmed = line.trimStart();
      if (trimmed.startsWith("- ")) {
        tags.push(unquote(trimmed.slice(2)));
        continue;
      } else if (trimmed === "") {
        continue;
      }
      inTagsBlock = false;
    }
    // Continuation lines (list items, indented values) belong to the key above.
    if (inExtraBlock && (line.startsWith(" ") || line.startsWith("\t") || line.startsWith("- "))) {
      extra.push(line);
      continue;
    }
    inExtraBlock = false;
    const idx = line.indexOf(":");
    if (idx < 0) continue;
    const key = line.slice(0, idx).trim();
    const val = line.slice(idx + 1).trim();
    if (!KNOWN_KEYS.has(key)) {
      extra.push(line);
      inExtraBlock = true;
      continue;
    }
    if (key === "tags") {
      if (val === "") {
        inTagsBlock = true;
        tags = [];
      } else if (val.startsWith("[") && val.endsWith("]")) {
        tags = val
          .slice(1, -1)
          .split(",")
          .map((s) => unquote(s))
          .filter(Boolean);
      } else {
        tags = [unquote(val)];
      }
    } else {
      map[key] = unquote(val);
    }
  }
  return { map, tags, extra };
}

function yamlScalar(s) {
  const needsQuote =
    s === "" ||
    s.includes(":") ||
    s.includes("#") ||
    s.includes("[") ||
    s.includes("]") ||
    s.includes(",") ||
    s !== s.trim();
  return needsQuote ? `"${s.replaceAll("\\", "\\\\").replaceAll('"', '\\"')}"` : s;
}

function renderTags(tags) {
  return tags.length === 0 ? "[]" : `[${tags.map(yamlScalar).join(", ")}]`;
}

function renderFrontmatter(t) {
  const modelLine = t.model ? `model: ${yamlScalar(t.model)}\n` : "";
  // Absent rather than empty when the task belongs to no backlog item, which
  // is what the app writes too — the two must agree byte for byte, or every
  // alternating write churns the file (T-0253).
  const backlogLine = t.backlog ? `backlog: ${yamlScalar(t.backlog)}\n` : "";
  // JS String(3) is "3" (never "3.0"), matching the Rust render_order rule.
  const orderLine = t.order !== null && t.order !== undefined ? `order: ${String(t.order)}\n` : "";
  const scheduledLine = t.scheduled ? `scheduled: ${t.scheduled}\n` : "";
  const durationLine =
    typeof t.duration === "number" && Number.isFinite(t.duration) && t.duration > 0
      ? `duration: ${Math.trunc(t.duration)}\n`
      : "";
  const archivedLine = t.archived ? "archived: true\n" : "";
  // Keys the CLI does not manage, in their original order and position
  // (between `archived` and `created`, matching the documented schema).
  const extraLines = t.extra?.length ? `${t.extra.join("\n")}\n` : "";
  // `completed` is only written while it carries a time, like the app —
  // otherwise every alternating write would churn pre-T-0727 files. It sits
  // right after `updated`, the stamp it was taken with.
  const completedLine = t.completed ? `completed: ${t.completed}\n` : "";
  return (
    `---\n` +
    `id: ${t.id}\n` +
    `title: ${yamlScalar(t.title)}\n` +
    `status: ${t.status}\n` +
    `assignee: ${t.assignee}\n` +
    `project: ${yamlScalar(t.project)}\n` +
    backlogLine +
    `priority: ${t.priority}\n` +
    modelLine +
    orderLine +
    `due: ${t.due}\n` +
    scheduledLine +
    durationLine +
    `tags: ${renderTags(t.tags)}\n` +
    archivedLine +
    extraLines +
    `created: ${t.created}\n` +
    `updated: ${t.updated}\n` +
    completedLine +
    `---\n`
  );
}

function parseTaskFile(file) {
  const content = fs.readFileSync(file, "utf-8");
  const { front, body } = splitFrontmatter(content);
  const { map, tags, extra } = parseFrontmatter(front);
  const get = (k, dflt = "") => map[k] ?? dflt;
  const orderRaw = map.order !== undefined ? Number(map.order) : NaN;
  const durationRaw = map.duration !== undefined ? Number(map.duration) : NaN;
  return {
    id: get("id"),
    title: get("title"),
    status: get("status") || "inbox",
    assignee: get("assignee") || "me",
    project: get("project"),
    backlog: get("backlog"),
    priority: get("priority") || "medium",
    model: get("model"),
    order: Number.isFinite(orderRaw) ? orderRaw : null,
    due: get("due"),
    scheduled: get("scheduled"),
    duration: Number.isFinite(durationRaw) && durationRaw > 0 ? Math.trunc(durationRaw) : null,
    tags,
    archived: map.archived === "true",
    extra,
    created: get("created"),
    updated: get("updated"),
    completed: get("completed"),
    file: file.replaceAll("\\", "/"),
    body,
  };
}

function writeTaskFile(task) {
  fs.writeFileSync(task.file, renderFrontmatter(task) + task.body, "utf-8");
}

// ---------------------------------------------------------------------
// scan / index
// ---------------------------------------------------------------------

function scanTasks(vault) {
  const out = [];
  // Active tasks live in tasks/, archived ones in tasks/archive/. Scanning
  // both keeps archived tasks in the index and reserves their ids. Reading
  // tasks/ non-recursively skips the archive/ subdir (no .md extension), so
  // the two passes never double-count. Mirrors src-tauri/src/tasks.rs.
  scanDirInto(path.join(vault, "tasks"), out);
  scanDirInto(path.join(vault, "tasks", "archive"), out);
  out.sort((a, b) => a.id.localeCompare(b.id));
  return out;
}

function scanDirInto(dir, out) {
  if (!fs.existsSync(dir)) return;
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith(".md") || name === "_index.md") continue;
    try {
      out.push(parseTaskFile(path.join(dir, name)));
    } catch {
      /* skip unparsable files, like the app does */
    }
  }
}

function regenerateIndex(vault) {
  const tasks = scanTasks(vault);
  const vaultPrefix = path.resolve(vault).replaceAll("\\", "/");
  const entries = tasks.map((t) => ({
    id: t.id,
    title: t.title,
    status: t.status,
    assignee: t.assignee,
    project: t.project,
    backlog: t.backlog,
    priority: t.priority,
    model: t.model,
    order: t.order,
    due: t.due,
    scheduled: t.scheduled ?? "",
    duration: t.duration ?? null,
    tags: t.tags,
    archived: t.archived,
    depends_on: depsOf(t),
    created: t.created,
    updated: t.updated,
    completed: t.completed ?? "",
    file: t.file.startsWith(vaultPrefix)
      ? t.file.slice(vaultPrefix.length).replace(/^\//, "")
      : t.file,
  }));
  const indexFile = path.join(vault, "_ai", "index", "tasks.json");
  fs.mkdirSync(path.dirname(indexFile), { recursive: true });
  fs.writeFileSync(indexFile, JSON.stringify(entries, null, 2), "utf-8");
}

function findTask(vault, id) {
  const prefix = `${id} `;
  // An archived task lives under tasks/archive/, so search both directories.
  for (const dir of [path.join(vault, "tasks"), path.join(vault, "tasks", "archive")]) {
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir)) {
      if (name.startsWith(prefix) && name.endsWith(".md")) {
        return parseTaskFile(path.join(dir, name));
      }
    }
  }
  fail(`task ${id} not found in ${path.join(vault, "tasks")}`);
}

/** `findTask` without the exit — for callers that tolerate a missing task. */
function findTaskQuiet(vault, id) {
  const prefix = `${id} `;
  for (const dir of [path.join(vault, "tasks"), path.join(vault, "tasks", "archive")]) {
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir)) {
      if (name.startsWith(prefix) && name.endsWith(".md")) {
        return parseTaskFile(path.join(dir, name));
      }
    }
  }
  return null;
}

function today() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** `YYYY-MM-DD HH:MM` in local time — the completion stamp (T-0727). */
function nowDatetime() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// ---------------------------------------------------------------------
// numbering — must stay identical to src-tauri/src/tasks.rs
// ---------------------------------------------------------------------

// The next free task id. `scanTasks` covers `tasks/archive/` too, so an
// archived task still reserves its number: reusing one would give two tasks
// the same id, and every link to the old one would resolve to the new task.
// Mirrors `next_id`.
function nextId(existing) {
  const max = existing.reduce((acc, t) => {
    const n = Number.parseInt(String(t.id).replace(/^T-/, ""), 10);
    return Number.isFinite(n) && n > acc ? n : acc;
  }, 0);
  return `T-${String(max + 1).padStart(4, "0")}`;
}

// Manual sort position for a task appended to the end of its status column.
// Mirrors `next_order`; tasks with no `order` are ignored, as they are there.
function nextOrder(existing, status) {
  const max = existing
    .filter((t) => t.status === status)
    .reduce((acc, t) => (typeof t.order === "number" && t.order > acc ? t.order : acc), 0);
  return max + 1;
}

// Mirrors `sanitize_filename`: the characters Windows forbids in a filename
// become `-`, and a title made only of those falls back to `untitled`.
function sanitizeFilename(title) {
  const cleaned = title.replace(/[\\/:*?"<>|]/g, "-");
  const trimmed = cleaned.trim().replace(/^\.+|\.+$/g, "");
  return trimmed === "" ? "untitled" : trimmed;
}

// ---------------------------------------------------------------------
// commands
// ---------------------------------------------------------------------

function cmdList(vault, flags) {
  let tasks = scanTasks(vault).filter((t) => !t.archived);
  if (flags.status) tasks = tasks.filter((t) => t.status === flags.status);
  if (flags.assignee) tasks = tasks.filter((t) => t.assignee === flags.assignee);
  if (flags.project) tasks = tasks.filter((t) => t.project === flags.project);
  regenerateIndex(vault);
  if (flags.json) {
    console.log(JSON.stringify(tasks.map(({ body: _body, ...rest }) => rest), null, 2));
    return;
  }
  if (tasks.length === 0) {
    console.log("no matching tasks");
    return;
  }
  // `waiting-on` lists the predecessors still open, so an agent picking a task
  // sees at a glance that one is not startable yet.
  const all = scanTasks(vault);
  const rows = tasks.map((t) => [
    t.id,
    t.status,
    t.assignee,
    t.priority,
    t.project,
    t.due,
    unresolvedDeps(t, all)
      .map((d) => d.id)
      .join(","),
    t.title,
  ]);
  const header = ["id", "status", "assignee", "priority", "project", "due", "waiting-on", "title"];
  const widths = header.map((h, i) => Math.max(h.length, ...rows.map((r) => String(r[i]).length)));
  const fmt = (r) => r.map((c, i) => String(c).padEnd(widths[i])).join("  ");
  console.log(fmt(header));
  for (const r of rows) console.log(fmt(r));
}

// ---------------------------------------------------------------------
// dependencies — mirrors `unresolved_deps` / `would_create_cycle` in tasks.rs
// ---------------------------------------------------------------------

// `depends_on` is not in KNOWN_KEYS, so it travels in `extra` like `blocked`.
// Read it back from there: inline `[a, b]` or a `- a` block.
function depsOf(task) {
  const lines = task.extra ?? [];
  const at = lines.findIndex((l) => /^depends_on\s*:/.test(l.trimStart()));
  if (at < 0) return [];
  const val = lines[at].slice(lines[at].indexOf(":") + 1).trim();
  if (val.startsWith("[") && val.endsWith("]")) {
    return val
      .slice(1, -1)
      .split(",")
      .map((s) => unquote(s))
      .filter(Boolean);
  }
  if (val !== "") return [unquote(val)];
  const out = [];
  for (const l of lines.slice(at + 1)) {
    const t = l.trimStart();
    if (!t.startsWith("- ")) break;
    out.push(unquote(t.slice(2)));
  }
  return out;
}

/** Replaces the whole list; an empty list removes the key. */
function setDeps(task, deps) {
  const lines = task.extra ?? [];
  const at = lines.findIndex((l) => /^depends_on\s*:/.test(l.trimStart()));
  let keep = lines;
  if (at >= 0) {
    let end = at + 1;
    while (end < lines.length && /^(\s|- )/.test(lines[end])) end++;
    keep = [...lines.slice(0, at), ...lines.slice(end)];
  }
  task.extra = deps.length ? [...keep, `depends_on: ${renderTags(deps)}`] : keep;
}

/** Predecessors not finished yet. `review` or `done` (archived or not) and ids
 *  that match no task count as resolved, like the app. */
function unresolvedDeps(task, all) {
  return depsOf(task)
    .map((d) => all.find((t) => t.id === d))
    .filter((t) => t && !satisfiesDependency(t.status));
}

function wouldCreateCycle(id, deps, all) {
  const stack = [...deps];
  const seen = new Set();
  while (stack.length) {
    const cur = stack.pop();
    if (cur === id) return true;
    if (seen.has(cur)) continue;
    seen.add(cur);
    const t = all.find((x) => x.id === cur);
    if (t) stack.push(...depsOf(t));
  }
  return false;
}

/** Refuses to start a task whose predecessors are still open, unless forced. */
function checkStartable(task, all, flags) {
  if (flags.force) return;
  const open = unresolvedDeps(task, all);
  if (open.length === 0) return;
  const list = open.map((t) => `${t.id} ${t.title} [${t.status}]`).join(", ");
  fail(
    `task ${task.id} depends on unfinished tasks: ${list}. ` +
      "Do not start it; tell the owner. Only the owner may allow --force.",
  );
}

function applyUpdates(task, flags, all) {
  const editable = ["status", "assignee", "project", "backlog", "priority", "model", "due", "scheduled"];
  let changed = false;
  const wasDone = task.status === "done";
  for (const key of editable) {
    if (flags[key] !== undefined) {
      task[key] = flags[key];
      changed = true;
    }
  }
  if (flags.duration !== undefined) {
    const n = Number(flags.duration);
    task.duration = flags.duration === "" || !Number.isFinite(n) || n <= 0 ? null : Math.trunc(n);
    changed = true;
  }
  // The completion stamp belongs to the transition, not the state — taken
  // when `done` is entered, cleared when it is left, never touched otherwise.
  // Mirrors `update_task` in src-tauri/src/tasks.rs.
  if (flags.status !== undefined) {
    const nowDone = task.status === "done";
    if (nowDone && !wasDone && !task.completed) {
      task.completed = nowDatetime();
    } else if (!nowDone && wasDone) {
      task.completed = "";
    }
  }
  if (flags["depends-on"] !== undefined) {
    const deps = [
      ...new Set(
        flags["depends-on"]
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      ),
    ];
    if (deps.length && wouldCreateCycle(task.id, deps, all)) {
      fail(`${task.id} cannot depend on ${deps.join(", ")}: that would make a dependency cycle`);
    }
    setDeps(task, deps);
    changed = true;
  }
  if (flags.status === "doing") checkStartable(task, all, flags);
  if (flags.blocked !== undefined) {
    applyBlocked(task, flags);
    changed = true;
  }
  return changed;
}

/**
 * `blocked` / `blocked_note` / `blocked_since` live in the carried-through
 * `extra` lines. Blocking records today as the start of the wait (the board
 * counts days from it); unblocking clears all three.
 */
function applyBlocked(task, flags) {
  const existing = task.extra ?? [];
  const keep = existing.filter((line) => !/^blocked(_note|_since)?\s*:/.test(line.trimStart()));
  if (flags.blocked === "false") {
    task.extra = keep;
    return;
  }
  // Re-blocking an already-blocked task must not restart the day counter.
  const since = existing.find((line) => /^blocked_since\s*:/.test(line.trimStart()));
  const lines = ["blocked: true"];
  if (typeof flags["blocked-note"] === "string") {
    lines.push(`blocked_note: ${yamlScalar(flags["blocked-note"])}`);
  }
  lines.push(since ?? `blocked_since: ${today()}`);
  task.extra = [...keep, ...lines];
}

const STATUSES = ["inbox", "todo", "doing", "review", "done"];

/**
 * The Description text a `--body-file` carries, whichever way it was written.
 *
 * The file is documented as the Description's text, but writing it with its
 * own `## Description` heading is the obvious mistake to make — and the CLI
 * adds that heading itself, so the task came out with two (T-0426). A leading
 * heading is therefore dropped. A `## Plan` or `## Results` heading is refused
 * instead: a non-empty Plan means an approved plan and Results is the agent's
 * report, so neither can be filled in by creating a task. Headings inside a
 * fenced code block are prose, not structure, and are left alone.
 */
function descriptionFromBodyFile(text) {
  const lines = text.replace(/^﻿/, "").split(/\r?\n/);
  const first = lines.findIndex((line) => line.trim() !== "");
  if (first !== -1 && /^##\s+Description$/i.test(lines[first].trim())) {
    lines.splice(0, first + 1);
  }
  let fence = null;
  for (const line of lines) {
    const marker = line.match(/^\s*(`{3,}|~{3,})/);
    if (marker) {
      if (fence === null) fence = marker[1][0];
      else if (marker[1][0] === fence) fence = null;
      continue;
    }
    if (fence === null && /^##\s+(Description|Plan|Results)$/i.test(line.trim())) {
      fail(
        `--body-file has its own '${line.trim()}' section — pass only the Description's ` +
          "text; Plan and Results start empty on a new task",
      );
    }
  }
  return lines.join("\n").replace(/^\s*\n/, "").replace(/\s+$/, "");
}

/**
 * Create a task file the way the app's `create_task` does — same id, same
 * `order`, same filename — so a task filed from a session is indistinguishable
 * from one filed on the board. The numbering has to match: if the two drifted
 * apart, an agent and the app would hand out the same id to different tasks.
 */
function cmdCreate(vault, flags) {
  const title = flags.title;
  if (!title) fail('usage: task-cli create --title "..." [...]');

  const status = flags.status ?? "inbox";
  if (!STATUSES.includes(status)) {
    fail(`unknown status '${status}' — one of ${STATUSES.join(", ")}`);
  }
  // Only a human marks a task done, in the app. Creating one already done
  // would be that same write by another route.
  if (status === "done") fail("refusing to create a task with status 'done' — a human sets that");

  let body = "\n## Description\n\n## Plan\n\n## Results\n";
  if (flags["body-file"]) {
    let text;
    try {
      text = fs.readFileSync(flags["body-file"], "utf-8");
    } catch (e) {
      fail(`cannot read --body-file ${flags["body-file"]}: ${e.message}`);
    }
    body = `\n## Description\n\n${descriptionFromBodyFile(text)}\n\n## Plan\n\n## Results\n`;
  }

  const existing = scanTasks(vault);
  const now = today();
  const dir = path.join(vault, "tasks");
  fs.mkdirSync(dir, { recursive: true });
  const id = nextId(existing);
  const task = {
    id,
    title,
    status,
    assignee: flags.assignee ?? "me",
    project: flags.project ?? "",
    backlog: flags.backlog ?? "",
    priority: flags.priority ?? "medium",
    model: flags.model ?? "",
    order: nextOrder(existing, status),
    due: flags.due ?? "",
    scheduled: flags.scheduled ?? "",
    duration: (() => {
      const n = Number(flags.duration);
      return flags.duration !== undefined && Number.isFinite(n) && n > 0 ? Math.trunc(n) : null;
    })(),
    tags: flags.tags ? flags.tags.split(",").map((s) => s.trim()).filter(Boolean) : [],
    archived: false,
    // `confirm` and `worktree` are not in KNOWN_KEYS, so they travel as extra
    // lines — which `renderFrontmatter` emits between `archived` and `created`,
    // exactly where the documented schema puts them.
    extra: [
      ...(flags.confirm ? ["confirm: true"] : []),
      ...(flags.worktree ? ["worktree: true"] : []),
    ],
    created: now,
    updated: now,
    // A new task starts with no completion time (see `create_task` in
    // src-tauri/src/tasks.rs) — and `create` refuses `done` anyway.
    completed: "",
    file: path.join(dir, `${id} ${sanitizeFilename(title)}.md`).replaceAll("\\", "/"),
    body,
  };
  if (flags["depends-on"]) {
    // A new task has no dependents yet, so it cannot close a loop.
    setDeps(task, [...new Set(flags["depends-on"].split(",").map((s) => s.trim()).filter(Boolean))]);
  }
  if (fs.existsSync(task.file)) fail(`${task.file} already exists`);
  writeTaskFile(task);
  regenerateIndex(vault);
  if (flags.json) {
    const { body: _body, ...rest } = task;
    console.log(JSON.stringify(rest, null, 2));
    return;
  }
  console.log(`created ${task.id} (status: ${task.status}) — ${task.file}`);
}

/**
 * Drop the markers of sessions that provably no longer hold their task: the
 * task has left `doing` (reported, marked done by hand, archived) or its file
 * is gone. Nothing is dropped on age — see `lib/session-marker.mjs` for why.
 *
 * Cheap enough to run before any command that reads or writes markers.
 */
function sweepDeadMarkers(vault) {
  return sweepMarkers(vault, (marker) => findTaskQuiet(vault, marker.id)?.status !== "doing");
}

function cmdStart(vault, id, flags) {
  const task = findTask(vault, id);
  if (task.status === "review" || task.status === "done") {
    fail(`task ${id} is '${task.status}' — only inbox/todo/doing tasks can be started`);
  }
  const all = scanTasks(vault);
  checkStartable(task, all, flags);
  task.status = "doing";
  task.updated = today();
  writeTaskFile(task);
  sweepDeadMarkers(vault);
  // Starting a task takes it over: one task is worked by one session at a
  // time, so whatever marker another session left for it is stale (T-0246).
  clearMarkersForTask(vault, task.id);
  // One marker per session, keyed by the session id Claude Code exports, so
  // two sessions started at once no longer overwrite each other (T-0243).
  const key = sessionKey(flags.session);
  writeMarker(vault, key, {
    session_id: key,
    host_session_id: hostSessionId(),
    id: task.id,
    file: path.relative(vault, task.file).replaceAll("\\", "/"),
    started: new Date().toISOString(),
  });
  dropLegacyMarker(vault);
  regenerateIndex(vault);
  console.log(`started ${task.id} (status: doing) — ${task.file}`);
  console.log(`session name: ${taskSessionName(vault, task.id)}`);
  for (const dep of depsOf(task).map((d) => all.find((t) => t.id === d))) {
    if (dep?.status === "review") {
      console.log(
        `review predecessor: ${dep.id} ${dep.title} — if its branch is not merged yet, cut this task's branch from it, not from main`,
      );
    }
  }
}

/** Prints a session name and writes nothing: for a parent naming a child. */
function cmdName(vault, id, flags) {
  if (id) {
    findTask(vault, id);
    console.log(taskSessionName(vault, id));
    return;
  }
  if (!flags.title) fail('usage: task-cli name <id> | [--project p] --title "..."');
  console.log(sessionName(projectLabel(vault, flags.project), "", flags.title));
}

function cmdUpdate(vault, id, flags) {
  const task = findTask(vault, id);
  if (!applyUpdates(task, flags, scanTasks(vault))) {
    fail(
      "nothing to update — pass at least one of --status/--assignee/--project/--backlog/--priority/--model/--due/--blocked/--depends-on",
    );
  }
  task.updated = today();
  writeTaskFile(task);
  regenerateIndex(vault);
  console.log(`updated ${task.id} — ${task.file}`);
}

/**
 * Archive a task the way the app does: `archived: true` in the frontmatter and
 * the file moved into `tasks/archive/` under the same name. The index is
 * rebuilt, since it carries archived tasks too. Archiving twice is a no-op.
 */
function cmdArchive(vault, id) {
  const task = findTask(vault, id);
  const archiveDir = path.join(vault, "tasks", "archive");
  if (path.basename(path.dirname(task.file)) === "archive") {
    console.log(`${task.id} is already archived — ${task.file}`);
    return;
  }
  task.archived = true;
  task.updated = today();
  const target = path.join(archiveDir, path.basename(task.file));
  if (fs.existsSync(target)) fail(`${target} already exists — not overwriting`);
  fs.mkdirSync(archiveDir, { recursive: true });
  const from = task.file;
  task.file = target;
  writeTaskFile(task);
  fs.rmSync(from);
  regenerateIndex(vault);
  console.log(`archived ${task.id} — ${target}`);
}

// ---------------------------------------------------------------------
// ordering — `order` is the manual position inside one status column, the
// same number the app's kanban writes. Unordered tasks sort after ordered
// ones, by id (mirrors the app).
// ---------------------------------------------------------------------

function byOrder(a, b) {
  const ao = typeof a.order === "number" ? a.order : Number.POSITIVE_INFINITY;
  const bo = typeof b.order === "number" ? b.order : Number.POSITIVE_INFINITY;
  if (ao !== bo) return ao < bo ? -1 : 1;
  return a.id.localeCompare(b.id);
}

/** The live (not archived) tasks of one status column, in display order. */
function columnOf(all, status) {
  return all.filter((t) => !t.archived && t.status === status).sort(byOrder);
}

/** Writes `order: 1..n` down a column; only files whose value changes are touched. */
function renumber(column) {
  let touched = 0;
  column.forEach((t, i) => {
    if (t.order !== i + 1) {
      t.order = i + 1;
      writeTaskFile(t);
      touched++;
    }
  });
  return touched;
}

/** Warns when a task sits before an unfinished predecessor in the same column. */
function warnDependencyOrder(column) {
  const pos = new Map(column.map((t, i) => [t.id, i]));
  for (const t of column) {
    for (const d of depsOf(t)) {
      if (pos.has(d) && pos.get(d) > pos.get(t.id)) {
        console.error(`task-cli: warning: ${t.id} is ordered before ${d}, which it depends on`);
      }
    }
  }
}

/**
 * `reorder <id>...`: the listed tasks go to the top of their status column in
 * the given order; the column's other tasks follow in their current order.
 * The column is renumbered 1..n, so ids of different statuses may be mixed.
 */
function cmdReorder(vault, ids, flags) {
  if (ids.length === 0) fail("usage: task-cli reorder <id> [<id> ...]");
  if (new Set(ids).size !== ids.length) fail("reorder: an id is listed twice");
  const all = scanTasks(vault);
  const listed = ids.map((id) => {
    const t = all.find((x) => x.id === id);
    if (!t) fail(`task ${id} not found`);
    if (t.archived) fail(`task ${id} is archived and has no place in a column`);
    return t;
  });
  const statuses = [...new Set(listed.map((t) => t.status))];
  let touched = 0;
  for (const status of statuses) {
    const head = listed.filter((t) => t.status === status);
    const headIds = new Set(head.map((t) => t.id));
    const rest = columnOf(all, status).filter((t) => !headIds.has(t.id));
    const column = [...head, ...rest];
    warnDependencyOrder(column);
    touched += renumber(column);
    console.log(`${status}: ${column.map((t) => t.id).join(" ")}`);
  }
  regenerateIndex(vault);
  console.log(`reordered ${ids.length} task(s), ${touched} file(s) written`);
}

/**
 * `move <id> --before|--after <ref>`: one task to a new place in its column.
 * Takes the midpoint of its new neighbours, so only its own file is written;
 * the whole column is renumbered when there is no room for one.
 */
function cmdMove(vault, id, flags) {
  const refId = flags.before ?? flags.after;
  if (!id || !refId || (flags.before && flags.after)) {
    fail("usage: task-cli move <id> (--before <id> | --after <id>)");
  }
  if (id === refId) fail("move: a task cannot be placed relative to itself");
  const all = scanTasks(vault);
  const task = all.find((t) => t.id === id);
  const ref = all.find((t) => t.id === refId);
  if (!task) fail(`task ${id} not found`);
  if (!ref) fail(`task ${refId} not found`);
  if (task.archived || ref.archived) fail("move: archived tasks have no place in a column");
  if (task.status !== ref.status) {
    fail(`move: ${id} is ${task.status} but ${refId} is ${ref.status}; order is kept per status`);
  }
  const column = columnOf(all, task.status).filter((t) => t.id !== id);
  const at = column.findIndex((t) => t.id === refId) + (flags.before ? 0 : 1);
  const prev = column[at - 1];
  const next = column[at];
  const lo = prev ? prev.order : 0;
  const hi = next ? next.order : null;
  const room =
    (prev === undefined || typeof lo === "number") &&
    (next === undefined || typeof hi === "number") &&
    (hi === null || lo < hi);
  let written;
  if (room) {
    const mid = hi === null ? lo + 1 : (lo + hi) / 2;
    // A midpoint that collapses onto a neighbour means the gap is used up.
    if (mid > lo && (hi === null || mid < hi)) {
      task.order = mid;
      writeTaskFile(task);
      written = 1;
    }
  }
  const sequence = [...column.slice(0, at), task, ...column.slice(at)];
  if (written === undefined) written = renumber(sequence);
  warnDependencyOrder(sequence);
  regenerateIndex(vault);
  console.log(`${task.status}: ${sequence.map((t) => t.id).join(" ")}`);
  console.log(`moved ${id}, ${written} file(s) written`);
}

function cmdReport(vault, id) {
  const task = findTask(vault, id);
  // Reporting leaves `done` behind, so the completion stamp goes with it.
  if (task.status === "done") task.completed = "";
  task.status = "review";
  task.updated = today();
  writeTaskFile(task);
  clearMarkersForTask(vault, id);
  sweepDeadMarkers(vault);
  regenerateIndex(vault);
  console.log(`reported ${task.id} (status: review) — remember to fill its ## Results section`);
}

/**
 * The directory of which session is working which task — the answer to "who
 * has T-0200 open right now" (T-0243).
 *
 * A session hands a finding to another one by looking its task up here and
 * sending to the `host_session_id` with the desktop app's `send_message`.
 *
 * The listing is swept first, so every row's task is still `doing` and no task
 * appears twice. It is still not proof of life: a session that died without
 * reporting keeps its row until the task is closed or another session takes it
 * over, and sending to it simply fails.
 */
function cmdSessions(vault, flags) {
  sweepDeadMarkers(vault);
  const self = sessionKey(flags.session);
  const rows = listMarkers(vault).map((m) => {
    const task = findTaskQuiet(vault, m.id);
    const title = task?.title ?? "";
    const status = task?.status ?? "";
    return {
      session_id: m.session_id ?? "",
      host_session_id: m.host_session_id ?? "",
      task: m.id,
      title,
      status,
      started: m.started ?? "",
      self: (m.session_id ?? "") === self,
    };
  });

  if (flags.json !== undefined) {
    console.log(JSON.stringify(rows, null, 2));
    return;
  }
  if (!rows.length) {
    console.log("no session is working a task");
    return;
  }
  for (const r of rows) {
    const mark = r.self ? "*" : " ";
    const addr = r.host_session_id || "(not addressable)";
    console.log(`${mark} ${r.task}  ${r.title}`);
    console.log(`    ${addr}  started ${r.started}`);
  }
  console.log("");
  console.log("* = this session. Send to another with the app's send_message,");
  console.log("  passing the address shown under it as session_id.");
}

// ---------------------------------------------------------------------
// entry
// ---------------------------------------------------------------------

function fail(msg) {
  console.error(`task-cli: ${msg}`);
  process.exit(1);
}

// Flags that stand alone. Everything else takes a value, so a bare `--confirm`
// would otherwise swallow the next argument (or fail for want of one).
const BOOLEAN_FLAGS = new Set(["json", "confirm", "worktree", "force"]);

function parseArgs(argv) {
  const positional = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--") && BOOLEAN_FLAGS.has(a.slice(2))) {
      flags[a.slice(2)] = true;
    } else if (a.startsWith("--")) {
      const key = a.slice(2);
      const val = argv[i + 1];
      if (val === undefined || val.startsWith("--")) fail(`missing value for --${key}`);
      flags[key] = val;
      i++;
    } else {
      positional.push(a);
    }
  }
  return { positional, flags };
}

const { positional, flags } = parseArgs(process.argv.slice(2));
const [command, id] = positional;

switch (command) {
  case "list": {
    cmdList(resolveVault(flags), flags);
    break;
  }
  case "create": {
    cmdCreate(resolveVault(flags), flags);
    break;
  }
  case "start": {
    if (!id) fail("usage: task-cli start <id>");
    cmdStart(resolveVault(flags), id, flags);
    break;
  }
  case "name": {
    cmdName(resolveVault(flags), id, flags);
    break;
  }
  case "update": {
    if (!id) fail("usage: task-cli update <id> [--status s] [...]");
    cmdUpdate(resolveVault(flags), id, flags);
    break;
  }
  case "archive": {
    if (!id) fail("usage: task-cli archive <id>");
    cmdArchive(resolveVault(flags), id);
    break;
  }
  case "reorder": {
    cmdReorder(resolveVault(flags), positional.slice(1), flags);
    break;
  }
  case "move": {
    cmdMove(resolveVault(flags), id, flags);
    break;
  }
  case "report": {
    if (!id) fail("usage: task-cli report <id>");
    cmdReport(resolveVault(flags), id);
    break;
  }
  case "sessions": {
    cmdSessions(resolveVault(flags), flags);
    break;
  }
  default:
    fail(
      "usage: task-cli <list|create|start|name|update|archive|reorder|move|report|sessions> [args] (see file header for details)",
    );
}
