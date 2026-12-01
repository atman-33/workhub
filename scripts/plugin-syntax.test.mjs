// Every plugin script must at least parse. A hook with a syntax error fails on
// each run, and nothing else here loads the hook files, so one shipped broken
// (plugins/memory/hooks/inject.mjs) without any test turning red.
import { execFile } from "node:child_process";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";

const run = promisify(execFile);
const root = fileURLToPath(new URL("../plugins", import.meta.url));
const scripts = readdirSync(root, { recursive: true })
  .map(String)
  .filter((file) => file.endsWith(".mjs") && !file.includes("node_modules"));

describe("plugin scripts", () => {
  it("are found", () => {
    expect(scripts.length).toBeGreaterThan(0);
  });

  it.concurrent.each(scripts)("%s parses", async (file) => {
    await expect(run(process.execPath, ["--check", join(root, file)])).resolves.toBeDefined();
  }, 30_000);
});
