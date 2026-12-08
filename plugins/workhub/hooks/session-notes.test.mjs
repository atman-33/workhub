/**
 * The live-task brief and the pre-compaction checkpoint (T-1652).
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  checkpointPath,
  extractPrompts,
  formatTaskBrief,
  readTaskIndex,
  writeCheckpoint,
} from "./session-notes.mjs";

let vault;

beforeEach(() => {
  vault = mkdtempSync(join(os.tmpdir(), "workhub-notes-"));
});

afterEach(() => {
  rmSync(vault, { recursive: true, force: true });
});

describe("the task brief", () => {
  const task = (id, status, extra = {}) => ({ id, status, title: `title ${id}`, ...extra });

  it("lists only live doing and review tasks", () => {
    const brief = formatTaskBrief([
      task("T-1", "doing", { project: "app" }),
      task("T-2", "review"),
      task("T-3", "todo"),
      task("T-4", "review", { archived: true }),
    ]);
    expect(brief).toContain("- T-1 [app] title T-1");
    expect(brief).toContain("- T-2 title T-2");
    expect(brief).not.toMatch(/T-3|T-4/);
  });

  it("counts what it does not list", () => {
    const tasks = Array.from({ length: 13 }, (_, i) => task(`T-${i}`, "review"));
    expect(formatTaskBrief(tasks)).toContain("(3 more)");
  });

  it("says nothing when nothing is live or there is no index", () => {
    expect(formatTaskBrief([task("T-1", "done")])).toBe("");
    expect(readTaskIndex(vault)).toEqual([]);
  });
});

describe("the checkpoint", () => {
  it("takes what the owner said and leaves generated turns out", () => {
    const transcript = join(vault, "session.jsonl");
    const user = (content, extra = {}) => ({ type: "user", message: { content }, ...extra });
    writeFileSync(
      transcript,
      [
        user("first thing"),
        user("<system-reminder>hook</system-reminder>"),
        user("Base directory for this skill: x", { isMeta: true }),
        user([{ type: "text", text: "second thing" }]),
        { type: "assistant", message: { content: "reply" } },
      ]
        .map((e) => JSON.stringify(e))
        .join("\n"),
    );
    expect(extractPrompts(transcript)).toEqual(["first thing", "second thing"]);
    expect(extractPrompts(join(vault, "missing.jsonl"))).toEqual([]);
  });

  it("rewrites one file per session under _ai/state/checkpoints", () => {
    writeCheckpoint(vault, "abc", ["one"]);
    const path = writeCheckpoint(vault, "abc", ["two"]);
    expect(path).toBe(checkpointPath(vault, "abc"));
    expect(path).toBe(join(vault, "_ai", "state", "checkpoints", "abc.md"));
    const text = readFileSync(path, "utf8");
    expect(text).toContain("- two");
    expect(text).not.toContain("- one");
  });
});
