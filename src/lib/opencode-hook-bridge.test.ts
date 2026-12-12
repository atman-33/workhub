import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { hookContext, runHook } from "../../vault-template/.opencode/plugins/lib/hook-bridge";

// The OpenCode plugins run the Claude Code hooks themselves, so what needs
// pinning is the payload contract between the two, not the matching logic.
describe("OpenCode hook bridge", () => {
  let base = "";
  let vault = "";
  let repo = "";
  const put = (file: string, content: string) => {
    mkdirSync(join(file, ".."), { recursive: true });
    writeFileSync(file, content);
  };

  beforeAll(() => {
    base = mkdtempSync(join(tmpdir(), "workhub-bridge-"));
    vault = join(base, "vault");
    repo = join(base, "repo");
    put(join(vault, "tasks", "T-0001 note.md"), "body\n");
    put(join(vault, "_ai", "index", "tasks.json"), JSON.stringify([{ id: "T-0001", title: "x", status: "doing" }]));
    put(
      join(vault, ".claude", "project-context.json"),
      JSON.stringify({ projects: [{ name: "repo", path: repo }] }),
    );
    put(join(vault, ".claude", "rules-ex", "group", "ex.md"), "---\npaths: repo/src/**/*.ts\n---\nExtended rule.\n");
    put(join(repo, "CLAUDE.md"), "Repo instructions.\n");
    put(join(repo, "src", "a.ts"), "\n");
    put(
      join(base, "settings.json"),
      JSON.stringify({ enabledPlugins: { "workhub@workhub-marketplace": true } }),
    );
    vi.stubEnv("CLAUDE_USER_SETTINGS", join(base, "settings.json"));
    vi.stubEnv("WORKHUB_PLUGIN_ROOT", resolve("plugins/workhub"));
    vi.stubEnv("WORKHUB_VAULT", vault);
  });

  afterAll(() => {
    vi.unstubAllEnvs();
    rmSync(base, { recursive: true, force: true });
  });

  const context = (script: string, payload: Record<string, unknown> = {}) =>
    hookContext({
      plugin: "workhub",
      script,
      workspaceRoot: vault,
      payload: { session_id: `test-${Date.now()}-${Math.random()}`, ...payload },
    });
  const read = () => ({ tool_name: "Read", tool_input: { file_path: join(repo, "src", "a.ts") } });

  it("injects the task brief", async () => {
    expect(await context("hooks/task-brief.mjs")).toContain("T-0001");
  });

  it("injects target and extended rules for a touched file", async () => {
    expect(await context("hooks/harness/inject-target-rules.mjs", read())).toContain("Repo instructions.");
    expect(await context("hooks/harness/inject-extended-rules.mjs", read())).toContain("Extended rule.");
  });

  it("asks before a full-file write over a hand-written note", async () => {
    const answer = await runHook({
      plugin: "workhub",
      script: "hooks/vault-write-guard.mjs",
      workspaceRoot: vault,
      payload: { tool_name: "Write", tool_input: { file_path: join(vault, "tasks", "T-0001 note.md") } },
    });
    expect(answer?.hookSpecificOutput?.permissionDecision).toBe("ask");
  });

  it("runs nothing for a disabled plugin", async () => {
    expect(
      await runHook({ plugin: "engineering", script: "hooks/scripts/post-format-project.mjs", workspaceRoot: vault }),
    ).toBeNull();
  });
});
