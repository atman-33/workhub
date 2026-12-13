import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  estimateTokensFromJsonl,
  estimateTokensFromText,
  parseGitPorcelainFiles,
} from "./session-status.mjs";
import { byOrder, loadTasks, parseTask } from "./tasks.mjs";

test("parseTask parses frontmatter including inline and block depends_on", () => {
  const md = `---
id: T-0042
title: "Sample task"
status: doing
priority: high
blocked: true
blocked_note: "Waiting on API"
blocked_since: 2026-12-10
order: 3
depends_on:
  - T-0010
  - T-0011
project: workhub
backlog: B-067
---

## Description
Hello
`;
  const task = parseTask(md, "C:/vault/tasks/T-0042.md");
  assert.ok(task);
  assert.equal(task.id, "T-0042");
  assert.equal(task.title, "Sample task");
  assert.equal(task.status, "doing");
  assert.equal(task.blocked, true);
  assert.equal(task.blockedNote, "Waiting on API");
  assert.equal(task.blockedSince, "2026-12-10");
  assert.equal(task.order, 3);
  assert.deepEqual(task.dependsOn, ["T-0010", "T-0011"]);
  assert.equal(task.project, "workhub");
  assert.equal(task.backlog, "B-067");
});

test("byOrder sorts ordered tasks first, then unordered by id", () => {
  const list = [
    { id: "T-0003", order: undefined },
    { id: "T-0002", order: 10 },
    { id: "T-0001", order: 2 },
    { id: "T-0004", order: undefined },
  ];
  list.sort(byOrder);
  assert.deepEqual(
    list.map((t) => t.id),
    ["T-0001", "T-0002", "T-0003", "T-0004"],
  );
});

test("loadTasks computes waitingOn from unresolved predecessors", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "wh-ag-test-"));
  try {
    fs.mkdirSync(path.join(tmp, "tasks"));
    fs.mkdirSync(path.join(tmp, "_ai"));
    fs.writeFileSync(
      path.join(tmp, "tasks", "T-0001.md"),
      "---\nid: T-0001\ntitle: First\nstatus: review\n---\n",
    );
    fs.writeFileSync(
      path.join(tmp, "tasks", "T-0002.md"),
      "---\nid: T-0002\ntitle: Second\nstatus: todo\n---\n",
    );
    fs.writeFileSync(
      path.join(tmp, "tasks", "T-0003.md"),
      "---\nid: T-0003\ntitle: Third\nstatus: todo\ndepends_on: [T-0001, T-0002, T-9999]\n---\n",
    );

    const { tasks, error } = loadTasks(tmp);
    assert.equal(error, undefined);
    const t3 = tasks.find((t) => t.id === "T-0003");
    assert.ok(t3);
    assert.deepEqual(t3.waitingOn, ["T-0002"]);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("estimateTokensFromText and JSONL calculate reference token counts", () => {
  assert.equal(estimateTokensFromText("abcd"), 1);
  assert.equal(estimateTokensFromText("あいう"), 2);
  const jsonl = `${JSON.stringify({ content: "abcd" })}\n${JSON.stringify({ content: "あいう" })}\n`;
  assert.equal(estimateTokensFromJsonl(jsonl), 3);
});

test("parseGitPorcelainFiles filters internal vault dirs and keeps user notes", () => {
  const sample = [
    " M tasks/T-1720.md",
    "?? _ai/index/tasks.json",
    " M projects/0010-workhub/README.md",
    "R  knowledge/old.md -> knowledge/new.md",
    "?? .agents/skills/foo.md",
  ].join("\n");
  const files = parseGitPorcelainFiles(sample, "C:/vault");
  assert.deepEqual(
    files.map((f) => f.relPath),
    ["projects/0010-workhub/README.md", "knowledge/new.md"],
  );
});
