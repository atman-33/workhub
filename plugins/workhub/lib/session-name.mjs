// The session name convention (vault `CLAUDE.md`, *Session names*), in one
// place for `task-cli` and the session-title hook: agents composing it by hand
// produced `[sbr]`, `[SBR]` and the bare slug for the same project (T-0541
// follow-up).
//
// Mirrors `session_name` in src-tauri/src/actions.rs and `project_label` /
// `is_valid_alias` in src-tauri/src/vault_project.rs, which name the sessions
// the app launches itself. `session-name.test.mjs` repeats the Rust test cases.

import fs from "node:fs";
import path from "node:path";

/** Longest title, in characters (not UTF-16 units), kept in a session name. */
const TITLE_MAX_CHARS = 40;

export function sessionName(label, taskId, title) {
  const cut = [...title.trim()].slice(0, TITLE_MAX_CHARS).join("");
  const parts = [];
  if (label.trim()) parts.push(`[${label.trim()}]`);
  if (taskId.trim()) parts.push(taskId.trim());
  parts.push(cut);
  return parts.join(" ");
}

export function isValidAlias(alias) {
  return /^[\p{Alphabetic}\p{N}-]+$/u.test(alias);
}

/**
 * The README's `alias` when it declares a valid one, else the slug. Never an
 * error: a missing project or README just means the slug.
 */
export function projectLabel(vault, slug) {
  const name = (slug ?? "").trim();
  if (!name || name === ".." || /[\\/]/.test(name)) return name;
  for (const root of [path.join(vault, "projects"), path.join(vault, "archive", "projects")]) {
    let dirs;
    try {
      dirs = fs.readdirSync(root);
    } catch {
      continue;
    }
    const dir = dirs.find((d) => d === name || d.replace(/^\d+-/, "") === name);
    if (!dir) continue;
    const alias = frontmatterValue(path.join(root, dir, "README.md"), "alias");
    return isValidAlias(alias) ? alias : name;
  }
  return name;
}

/** The name of the session working `taskId`, or null when there is no such task. */
export function taskSessionName(vault, taskId) {
  const prefix = `${taskId} `;
  for (const dir of [path.join(vault, "tasks"), path.join(vault, "tasks", "archive")]) {
    let names;
    try {
      names = fs.readdirSync(dir);
    } catch {
      continue;
    }
    const name = names.find((n) => n.startsWith(prefix) && n.endsWith(".md"));
    if (!name) continue;
    const file = path.join(dir, name);
    const label = projectLabel(vault, frontmatterValue(file, "project"));
    return sessionName(label, taskId, frontmatterValue(file, "title"));
  }
  return null;
}

/**
 * `title` with the label of the task it names corrected, or null when there is
 * nothing to change. Only the `[label]` is replaced: the words after the id may
 * describe a follow-up rather than the task itself, so they are left alone.
 * A title naming no task, or several (`T-0001+T-0002`), is not touched.
 */
export function correctedTitle(vault, title) {
  const match = /^\s*(?:\[[^\]]*\]\s*)?(T-\d+)(?![\d+&,/])(.*)$/s.exec(title);
  if (!match) return null;
  const [, taskId, rest] = match;
  const expected = taskSessionName(vault, taskId);
  const label = expected && /^\[[^\]]*\]/.exec(expected)?.[0];
  if (!label) return null;
  const fixed = `${label} ${taskId}${rest}`;
  return fixed === title ? null : fixed;
}

function frontmatterValue(file, key) {
  let content;
  try {
    content = fs.readFileSync(file, "utf-8");
  } catch {
    return "";
  }
  const front = /^﻿?---\r?\n(.*?)\r?\n---/s.exec(content)?.[1] ?? "";
  const line = front.split(/\r?\n/).find((l) => l.startsWith(`${key}:`));
  if (!line) return "";
  const value = line.slice(key.length + 1).trim();
  const quoted = /^(["'])(.*)\1$/s.exec(value);
  if (quoted) return quoted[2];
  // A task title may contain `#`; only an alias line carries a trailing comment.
  return key === "alias" ? value.replace(/\s+#.*$/, "") : value;
}
