/** The machine-local stamp `cli.mjs reflect-done` writes (T-0386). */
import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { markReflected, readReflectState } from "./lib/reflect.mjs";

const NOW = 1_800_000_000;

let dir;
let previousHome;

beforeEach(() => {
  dir = mkdtempSync(join(os.tmpdir(), "workhub-reflect-"));
  previousHome = process.env.WORKHUB_ENGINE_HOME;
  process.env.WORKHUB_ENGINE_HOME = dir;
});

afterEach(() => {
  if (previousHome === undefined) delete process.env.WORKHUB_ENGINE_HOME;
  else process.env.WORKHUB_ENGINE_HOME = previousHome;
  rmSync(dir, { recursive: true, force: true });
});

describe("the reflect stamp", () => {
  it("is empty until reflect has run, then holds the time", () => {
    expect(readReflectState().lastReflectAt).toBeNull();
    markReflected(NOW);
    expect(readReflectState().lastReflectAt).toBe(NOW);
  });
});
