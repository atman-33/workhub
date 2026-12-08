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
  write("projects/0180-blade-remake/README.md", note("title: Blade\nalias: br"));
  mkdirSync(join(vault, "archive/projects/0200-game-threejs"), { recursive: true });
  write(
    "_ai/index/tasks.json",
    JSON.stringify([
      { id: "T-0005", project: "app-tools" },
      { id: "T-0006", project: "" },
      { id: "T-0610", project: "blade-remake" },
    ]),
  );
});
afterEach(() => rmSync(vault, { recursive: true, force: true }));

describe("census", () => {
  it("returns nothing when memory/notes/ is missing", () => {
    expect(census(vault)).toEqual([]);
  });

  it("reads frontmatter, then the task, then a name in the title or file name", () => {
    write("memory/notes/a.md", note("type: decision\nproject: app\ndecided: 2026-09-01"));
    write("memory/notes/c.md", note("type: decision\ntask: T-0005"));
    write("memory/notes/0020-app-tools-x.md", note("type: decision"));
    write("memory/notes/b.md", note("type: decision\ntitle: \"0010-app/B-001 y\""));
    write("memory/notes/d.md", note("type: lesson", "seen in T-0006"));
    expect(projectOf("a.md")).toMatchObject({ project: "app", via: "frontmatter", state: "active", date: "2026-09-01" });
    expect(projectOf("c.md")).toMatchObject({ project: "app-tools", via: "task T-0005", warning: "" });
    expect(projectOf("0020-app-tools-x.md")).toMatchObject({ project: "app-tools", via: "name", warning: "" });
    expect(projectOf("b.md")).toMatchObject({ project: "app", via: "name" });
    expect(projectOf("d.md")).toMatchObject({ project: "(none)", state: "none", type: "lesson" });
  });

  it("does not let an old file number override the content", () => {
    // The number 0010 now belongs to "app", but the note is about blade-remake.
    write(
      "memory/notes/0010-スピブレ-3d化-色は元絵のまま.md",
      note('type: decision\ntitle: "0010-スピブレ 3D化 色は元絵のまま"', "- [decision] 靴はブーツのまま (T-0610)。"),
    );
    expect(projectOf("0010-スピブレ-3d化-色は元絵のまま.md")).toMatchObject({
      project: "blade-remake",
      via: "task T-0610",
      warning: "",
    });
  });

  it("finds a project by its README alias, and by a single name in the body", () => {
    write("memory/notes/e.md", note('type: decision\ntitle: "br の操作"'));
    write("memory/notes/f.md", note("type: decision", "Applies to app-tools only."));
    expect(projectOf("e.md")).toMatchObject({ project: "blade-remake", via: "name" });
    expect(projectOf("f.md")).toMatchObject({ project: "app-tools", via: "body" });
  });

  it("warns when the clues disagree, keeping the strongest", () => {
    write("memory/notes/g.md", note("type: decision\nproject: app\ntask: T-0005"));
    const g = projectOf("g.md");
    expect(g).toMatchObject({ project: "app", via: "frontmatter" });
    expect(g.warning).toContain("clues disagree");
  });

  it("falls back to the folder number with a warning, and marks archived projects", () => {
    write("memory/notes/0200-hunter.md", note("type: decision"));
    const n = projectOf("0200-hunter.md");
    expect(n).toMatchObject({ project: "game-threejs", via: "number", state: "archived" });
    expect(n.warning).toContain("only the file number");
  });

  it("marks a project with no folder and skips non-Markdown files", () => {
    write("memory/notes/h.md", note("type: decision\nproject: gone"));
    write("memory/notes/.gitkeep", "");
    expect(census(vault)).toHaveLength(1);
    expect(projectOf("h.md")).toMatchObject({ project: "gone", state: "no-folder" });
  });
});
