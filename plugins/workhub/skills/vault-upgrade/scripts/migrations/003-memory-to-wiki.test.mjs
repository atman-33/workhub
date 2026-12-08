/**
 * Migration 003: the wiki layout.
 *
 * What matters: checkpoints are moved and never lost, notes are left alone, and
 * a second run is a no-op — including after an older plugin wrote a checkpoint
 * back.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import migration from "./003-memory-to-wiki.mjs";

const RUNNER = join(dirname(fileURLToPath(import.meta.url)), "..", "vault-upgrade.mjs");

let vault;

function write(rel, text) {
  const path = join(vault, rel);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text, "utf8");
}
const at = (rel) => join(vault, rel);
const git = (...args) => execFileSync("git", ["-C", vault, ...args], { encoding: "utf8" });
const commit = () => {
  git("add", "-A");
  git("commit", "-qm", "seed");
};
const apply = () =>
  spawnSync(process.execPath, [RUNNER, "apply", "003"], {
    encoding: "utf8",
    env: { ...process.env, WORKHUB_VAULT: vault },
  });

beforeEach(() => {
  vault = mkdtempSync(join(tmpdir(), "vault-upgrade-wiki-"));
  mkdirSync(at("tasks"), { recursive: true });
  mkdirSync(at("_ai"), { recursive: true });
});

afterEach(() => {
  rmSync(vault, { recursive: true, force: true });
});

describe("detect", () => {
  it("leaves a vault with no memory/ to migration 001", () => {
    expect(migration.detect(vault).needed).toBe(false);
  });

  it("says a vault on the wiki layout is current", () => {
    write("memory/wiki/log.md", "# log\n");
    write("memory/sources/.gitkeep", "");
    write("memory/notes/a.md", "# a\n");
    expect(migration.detect(vault).needed).toBe(false);
  });
});

// Every case shells out to git several times; on a loaded CI runner that can pass 5 s.
describe("apply (via the runner)", { timeout: 30_000 }, () => {
  beforeEach(() => {
    git("init", "-q");
    git("config", "user.email", "t@example.com");
    git("config", "user.name", "t");
    write("memory/episodes/.gitkeep", "");
    write("memory/episodes/s1.md", "one\n");
    write("memory/notes/.gitkeep", "");
    write("memory/notes/call.md", "a call\n");
  });

  it("creates the wiki folders, archives the checkpoints and keeps the notes", () => {
    commit();
    const { status, stdout } = apply();

    expect(status).toBe(0);
    expect(existsSync(at("memory/wiki"))).toBe(true);
    expect(existsSync(at("memory/sources/.gitkeep"))).toBe(true);
    expect(existsSync(at("memory/episodes"))).toBe(false);
    expect(readFileSync(at("archive/memory-episodes/s1.md"), "utf8")).toContain("one");
    expect(readFileSync(at("memory/notes/call.md"), "utf8")).toContain("a call");
    expect(stdout).toContain("1 note(s) waiting to be folded");
  });

  it("is a no-op the second time", () => {
    commit();
    apply();
    expect(apply().stdout).toContain("nothing to do");
  });

  it("archives a checkpoint written back after the move", () => {
    commit();
    apply();
    commit();
    write("memory/episodes/s2.md", "two\n");
    commit();

    expect(apply().status).toBe(0);
    expect(readFileSync(at("archive/memory-episodes/s2.md"), "utf8")).toContain("two");
    expect(existsSync(at("archive/memory-episodes/s1.md"))).toBe(true);
  });

  it("refuses a vault with uncommitted work", () => {
    const { status } = apply();
    expect(status).not.toBe(0);
    expect(existsSync(at("memory/episodes/s1.md"))).toBe(true);
  });
});
