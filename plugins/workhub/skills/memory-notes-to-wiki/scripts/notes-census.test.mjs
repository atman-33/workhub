import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { census } from "./notes-census.mjs";

let vault;
const write = (path, text) => {
  mkdirSync(dirname(join(vault, path)), { recursive: true });
  writeFileSync(join(vault, path), text);
};
const note = (fm, body = "") => `---\n${fm}\n---\n\n${body}\n`;
const projectOf = (file) => census(vault).find((n) => n.file === file);

beforeEach(() => {
  vault = mkdtempSync(join(tmpdir(), "notes-census-"));
  mkdirSync(join(vault, "projects/0010-app"), { recursive: true });
  mkdirSync(join(vault, "projects/0020-app-tools"), { recursive: true });
  mkdirSync(join(vault, "archive/projects/0200-game-threejs"), { recursive: true });
  write("_ai/index/tasks.json", JSON.stringify([{ id: "T-0005", project: "app-tools" }, { id: "T-0006", project: "" }]));
});
afterEach(() => rmSync(vault, { recursive: true, force: true }));

describe("census", () => {
  it("returns nothing when memory/notes/ is missing", () => {
    expect(census(vault)).toEqual([]);
  });

  it("prefers frontmatter project, then the name, then the task", () => {
    write("memory/notes/a.md", note("type: decision\nproject: app\ndecided: 2026-09-01"));
    write("memory/notes/0020-app-tools-T-0001-x.md", note("type: decision"));
    write("memory/notes/b.md", note("type: decision\ntitle: \"0010-app/B-001 y\""));
    write("memory/notes/c.md", note("type: decision\ntask: T-0005"));
    write("memory/notes/d.md", note("type: lesson", "seen in T-0006"));
    expect(projectOf("a.md")).toMatchObject({ project: "app", via: "frontmatter", state: "active", date: "2026-09-01" });
    expect(projectOf("0020-app-tools-T-0001-x.md")).toMatchObject({ project: "app-tools", via: "name" });
    expect(projectOf("b.md")).toMatchObject({ project: "app", via: "name" });
    expect(projectOf("c.md")).toMatchObject({ project: "app-tools", via: "task T-0005" });
    expect(projectOf("d.md")).toMatchObject({ project: "(none)", state: "none", type: "lesson" });
  });

  it("falls back to the folder number and marks archived projects", () => {
    write("memory/notes/0200-game-hunter.md", note("type: decision"));
    expect(projectOf("0200-game-hunter.md")).toMatchObject({ project: "game-threejs", state: "archived" });
  });

  it("marks a project with no folder and skips non-Markdown files", () => {
    write("memory/notes/e.md", note("type: decision\nproject: gone"));
    write("memory/notes/.gitkeep", "");
    expect(census(vault)).toHaveLength(1);
    expect(projectOf("e.md")).toMatchObject({ project: "gone", state: "no-folder" });
  });
});
