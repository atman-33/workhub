/**
 * Session names. The first block repeats the cases of the Rust tests in
 * `src-tauri/src/actions.rs`, so the app and the CLI cannot drift apart.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import os from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it } from "vitest";
import { correctedTitle, projectLabel, sessionName } from "../lib/session-name.mjs";

const CLI = fileURLToPath(new URL("./task-cli.mjs", import.meta.url));

let vault;

function project(folder, readme, root = "projects") {
  const dir = join(vault, root, folder);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "README.md"), `---\n${readme}\n---\n`, "utf-8");
}

function task(id, title, slug) {
  const front = [
    "---",
    `id: ${id}`,
    `title: ${title}`,
    "status: todo",
    `project: ${slug}`,
    "tags: []",
    "---",
    "",
  ].join("\n");
  writeFileSync(join(vault, "tasks", `${id} task.md`), front, "utf-8");
}

function cli(...args) {
  return execFileSync(process.execPath, [CLI, ...args, "--vault", vault], { encoding: "utf-8" });
}

beforeEach(() => {
  vault = mkdtempSync(join(os.tmpdir(), "session-name-"));
  mkdirSync(join(vault, "tasks"));
  mkdirSync(join(vault, "_ai"));
  project("0001-long-slug", "alias: LS # short");
  project("0002-plain", "status: active");
  task("T-0001", "Naming convention", "long-slug");
});

describe("sessionName", () => {
  it("puts the project first", () => {
    expect(sessionName("workhub", "T-0541", "Naming convention")).toBe(
      "[workhub] T-0541 Naming convention",
    );
  });

  it("omits the brackets without a project", () => {
    expect(sessionName("  ", "T-0541", "Tidy vault")).toBe("T-0541 Tidy vault");
  });

  it("is label and title without a task", () => {
    expect(sessionName("sbr", "", "Plan the next step")).toBe("[sbr] Plan the next step");
  });

  it("truncates only the title, by characters", () => {
    expect(sessionName("workhub", "T-0541", "𠮷".repeat(60))).toBe(
      `[workhub] T-0541 ${"𠮷".repeat(40)}`,
    );
  });
});

describe("projectLabel", () => {
  it("uses the alias, else the slug", () => {
    expect(projectLabel(vault, "long-slug")).toBe("LS");
    expect(projectLabel(vault, "plain")).toBe("plain");
    expect(projectLabel(vault, "missing")).toBe("missing");
  });

  it("ignores an invalid alias and reads archived projects", () => {
    project("0003-bad", "alias: has space");
    project("0004-old", 'alias: "古い"', join("archive", "projects"));
    expect(projectLabel(vault, "bad")).toBe("bad");
    expect(projectLabel(vault, "old")).toBe("古い");
  });
});

describe("correctedTitle", () => {
  it("replaces or adds the label and keeps the words", () => {
    for (const title of ["[ls] T-0001 follow-up", "[long-slug] T-0001 follow-up"]) {
      expect(correctedTitle(vault, title)).toBe("[LS] T-0001 follow-up");
    }
    expect(correctedTitle(vault, "T-0001 follow-up")).toBe("[LS] T-0001 follow-up");
  });

  it("leaves everything else alone", () => {
    task("T-0002", "Tidy", "");
    for (const title of [
      "[LS] T-0001 follow-up",
      "[ls] research without a task",
      "[ls] T-0001+T-0002 both",
      "[ls] T-9999 unknown",
      "T-0002 Tidy",
    ]) {
      expect(correctedTitle(vault, title)).toBeNull();
    }
  });
});

describe("task-cli", () => {
  it("name prints the session name without starting the task", () => {
    expect(cli("name", "T-0001")).toBe("[LS] T-0001 Naming convention\n");
    expect(cli("name", "--project", "long-slug", "--title", "Plan")).toBe("[LS] Plan\n");
  });

  it("start reports the session name", () => {
    expect(cli("start", "T-0001", "--session", "s1")).toContain(
      "session name: [LS] T-0001 Naming convention\n",
    );
  });
});
