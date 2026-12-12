// @ts-check
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  discoverPluginSkills,
  hashArtifact,
  hashDirectory,
  hashFile,
  isPluginEnabled,
  syncUserPlugins,
} from "./claude-plugin-sync-core.mjs";

/**
 * Drift detection hashes a synced artifact to decide whether the target was
 * edited by hand. A skill that writes scratch output into its own install
 * directory therefore used to read as a hand edit on every run — the real case
 * being `create-pull-request`, which documents writing to its own `.tmp/`.
 *
 * These tests pin both directions: declared runtime artifacts must not move the
 * hash, and anything that is actually shipped content must still move it.
 */

let root = "";
let skill = "";

/** @param {string} rel @param {string} content */
function write(rel, content) {
  const abs = join(skill, rel);
  mkdirSync(join(abs, ".."), { recursive: true });
  writeFileSync(abs, content, "utf8");
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "workhub-plugin-sync-hash-"));
  skill = join(root, "demo-skill");
  mkdirSync(skill, { recursive: true });
  write("SKILL.md", "# demo\n");
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("hashDirectory", () => {
  it("is stable for identical trees", () => {
    write("scripts/run.mjs", "export const x = 1;\n");
    const first = hashDirectory(skill);
    expect(hashDirectory(skill)).toBe(first);
  });

  it("moves when shipped content changes", () => {
    write("scripts/run.mjs", "export const x = 1;\n");
    const before = hashDirectory(skill);
    write("SKILL.md", "# demo changed\n");
    expect(hashDirectory(skill)).not.toBe(before);
  });

  it("moves when a shipped file is added", () => {
    const before = hashDirectory(skill);
    write("REFERENCE.md", "ref\n");
    expect(hashDirectory(skill)).not.toBe(before);
  });

  it("moves when a file is removed", () => {
    write("REFERENCE.md", "ref\n");
    const before = hashDirectory(skill);
    rmSync(join(skill, "REFERENCE.md"));
    expect(hashDirectory(skill)).not.toBe(before);
  });
});

describe("runtime artifacts", () => {
  it("ignores scratch the skill declares via `X/*`", () => {
    write(".gitignore", "# generated\n.tmp/*\n!.tmp/.gitkeep\n");
    const before = hashDirectory(skill);
    write(".tmp/pr-body.md", "# draft\n");
    write(".tmp/analysis.json", "{}\n");
    expect(hashDirectory(skill)).toBe(before);
  });

  it("ignores scratch the skill declares via a directory pattern", () => {
    write(".gitignore", "__pycache__/\n");
    const before = hashDirectory(skill);
    write("__pycache__/mod.cpython-312.pyc", "bytecode\n");
    expect(hashDirectory(skill)).toBe(before);
  });

  it("ignores a declared bare file name at any depth", () => {
    write(".gitignore", "config.json\n");
    const before = hashDirectory(skill);
    write("config.json", "{}\n");
    expect(hashDirectory(skill)).toBe(before);
  });

  it("ignores nested node_modules without a .gitignore", () => {
    const before = hashDirectory(skill);
    write("scripts/node_modules/dep/index.js", "module.exports = 1;\n");
    expect(hashDirectory(skill)).toBe(before);
  });

  it("ignores a nested .git directory without a .gitignore", () => {
    const before = hashDirectory(skill);
    write("vendor/repo/.git/HEAD", "ref: refs/heads/main\n");
    expect(hashDirectory(skill)).toBe(before);
  });

  it("still hashes the .gitignore itself, since it is shipped", () => {
    write(".gitignore", "config.json\n");
    const before = hashDirectory(skill);
    write(".gitignore", "config.json\nother.json\n");
    expect(hashDirectory(skill)).not.toBe(before);
  });

  it("does not extend a declared ignore to sibling content", () => {
    write(".gitignore", ".tmp/*\n");
    const before = hashDirectory(skill);
    write(".tmp-scratch/note.md", "not the declared dir\n");
    expect(hashDirectory(skill)).not.toBe(before);
  });
});

describe("unsupported gitignore syntax", () => {
  it("skips negations rather than half-honouring them", () => {
    // `!.tmp/.gitkeep` alone must not make `.tmp` content count as shipped.
    write(".gitignore", "!.tmp/.gitkeep\n");
    const before = hashDirectory(skill);
    write(".tmp/pr-body.md", "# draft\n");
    expect(hashDirectory(skill)).not.toBe(before);
  });

  it("keeps counting files matched only by a general glob", () => {
    write(".gitignore", "*.log\n");
    const before = hashDirectory(skill);
    write("run.log", "output\n");
    expect(hashDirectory(skill)).not.toBe(before);
  });
});

describe("hashArtifact", () => {
  it("dispatches a directory to hashDirectory and a file to hashFile", () => {
    write(".gitignore", ".tmp/*\n");
    const before = hashArtifact(skill);
    write(".tmp/pr-body.md", "# draft\n");
    expect(hashArtifact(skill)).toBe(before);
    expect(hashArtifact(join(skill, "SKILL.md"))).toBe(hashFile(join(skill, "SKILL.md")));
  });

  it("returns an empty string for a path that does not exist", () => {
    expect(hashArtifact(join(root, "absent"))).toBe("");
  });
});

describe("enabled plugins and sync", () => {
  const saved = { ...process.env };
  let base = "";
  let cwd = "";
  let marketplaces = "";
  let oc = "";

  const put = (file, content) => {
    mkdirSync(join(file, ".."), { recursive: true });
    writeFileSync(file, content, "utf8");
  };
  const inPlugin = (plugin, rel) =>
    join(marketplaces, "workhub-marketplace", "plugins", plugin, rel);
  const enable = (file, map) =>
    put(file, JSON.stringify({ enabledPlugins: map }));
  const userSettings = (names) =>
    enable(
      process.env.CLAUDE_USER_SETTINGS,
      Object.fromEntries(names.map((n) => [`${n}@workhub-marketplace`, true])),
    );
  const sync = () => syncUserPlugins({ cwd, marketplacesRoot: marketplaces, openCodeGlobalRoot: oc });

  beforeEach(() => {
    base = mkdtempSync(join(tmpdir(), "workhub-oc-sync-"));
    cwd = join(base, "vault");
    marketplaces = join(base, "marketplaces");
    oc = join(base, "opencode");
    mkdirSync(cwd, { recursive: true });
    process.env.CLAUDE_USER_SETTINGS = join(base, "settings.json");
    delete process.env.WORKHUB_PLUGIN_ROOT;
    delete process.env.PERSONA_PLUGIN_ROOT;
    userSettings(["workhub", "engineering"]);
    put(inPlugin("workhub", "skills/demo/SKILL.md"), "---\nname: demo\ndescription: >\n  Two\n  lines.\n---\nBody\n");
    put(inPlugin("workhub", "agents/helper.md"), "---\nname: helper\ndescription: Helps\ntools: Read\n---\nPrompt\n");
    put(inPlugin("workhub", "opencode-tools/tools/show.ts"), "export default 1;\n");
    put(inPlugin("workhub", "opencode-tools/lib/daemon.ts"), "daemon\n");
    put(inPlugin("engineering", "commands/build.md"), "Build\n");
    put(inPlugin("strategy", "skills/other/SKILL.md"), "---\nname: other\n---\n");
  });

  afterEach(() => {
    process.env = { ...saved };
    rmSync(base, { recursive: true, force: true });
  });

  it("lets project and then local settings override the user's", () => {
    enable(join(cwd, ".claude", "settings.json"), { "engineering@workhub-marketplace": false });
    expect(isPluginEnabled("engineering", cwd)).toBe(false);
    enable(join(cwd, ".claude", "settings.local.json"), { "engineering@workhub-marketplace": true });
    expect(isPluginEnabled("engineering", cwd)).toBe(true);
    expect(isPluginEnabled("persona", cwd)).toBe(false);
  });

  it("reads skills of enabled harness plugins only", () => {
    userSettings(["workhub", "strategy"]);
    const skills = discoverPluginSkills({ cwd, marketplacesRoot: marketplaces });
    expect(skills.map((s) => s.id)).toEqual(["demo"]);
    expect(skills[0]).toMatchObject({ description: "Two lines.", content: "Body\n" });
    // opencode drops a skill carrying a key that is present but undefined.
    expect(Object.keys(skills[0])).not.toContain("autoinvoke");
  });

  it("copies commands, agents and tools, then follows source changes", () => {
    expect(sync().copied).toEqual(["command/build.md", "agent/helper.md", "tool/show.ts"]);
    expect(readFileSync(join(oc, "agent", "helper.md"), "utf8")).toContain("mode: subagent");
    expect(readFileSync(join(oc, "lib", "daemon.ts"), "utf8")).toBe("daemon\n");
    expect(sync().copied).toEqual([]);
    put(inPlugin("engineering", "commands/build.md"), "Build 2\n");
    expect(sync().copied).toEqual(["command/build.md"]);
  });

  it("removes a disabled plugin's copies but keeps hand edits", () => {
    sync();
    put(join(oc, "agent", "helper.md"), "mine\n");
    userSettings([]);
    const report = sync();
    expect(report.removed).toEqual(["command/build.md", "tool/show.ts"]);
    expect(report.kept).toEqual(["agent/helper.md"]);
    expect(readFileSync(join(oc, "agent", "helper.md"), "utf8")).toBe("mine\n");
  });

  it("never takes over a file it did not write", () => {
    put(join(oc, "command", "build.md"), "my own build\n");
    expect(sync().kept).toEqual(["command/build.md"]);
    userSettings([]);
    sync();
    expect(readFileSync(join(oc, "command", "build.md"), "utf8")).toBe("my own build\n");
  });
});
