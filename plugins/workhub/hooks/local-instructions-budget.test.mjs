import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const hook = fileURLToPath(new URL("./local-instructions-budget.mjs", import.meta.url));

let vault;
beforeEach(() => {
  vault = mkdtempSync(join(tmpdir(), "local-budget-"));
});
afterEach(() => {
  rmSync(vault, { recursive: true, force: true });
});

function run() {
  return spawnSync(process.execPath, [hook], {
    env: { ...process.env, WORKHUB_VAULT: vault },
    encoding: "utf8",
  });
}

describe("local instructions budget", () => {
  it("stays silent without the file", () => {
    expect(run()).toMatchObject({ status: 0, stdout: "" });
  });

  it("stays silent at the limit", () => {
    writeFileSync(join(vault, "CLAUDE.local.md"), "a".repeat(4096));
    expect(run()).toMatchObject({ status: 0, stdout: "" });
  });

  it("warns over the limit", () => {
    writeFileSync(join(vault, "CLAUDE.local.md"), "a".repeat(4097));
    const { status, stdout } = run();
    expect(status).toBe(0);
    expect(JSON.parse(stdout).hookSpecificOutput.additionalContext).toContain("4097 bytes");
  });
});
