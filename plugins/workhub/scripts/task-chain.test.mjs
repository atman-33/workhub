/**
 * `task-chain` — preflight, init without touching `depends_on`, and the review
 * check on `mark`. Drives the real command line, like the other CLI tests.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it } from "vitest";

const CHAIN = fileURLToPath(new URL("./task-chain.mjs", import.meta.url));

let vault;

function seed({ id, title, status = "todo", deps, extra = [] }) {
  const front = [
    "---",
    `id: ${id}`,
    `title: ${title}`,
    `status: ${status}`,
    "assignee: claude-code",
    "project: ",
    "priority: medium",
    "due: ",
    "tags: []",
    ...extra,
    ...(deps ? [`depends_on: [${deps.join(", ")}]`] : []),
    "created: 2026-01-01",
    "updated: 2026-01-01",
    "---",
    "",
    "## Description",
    "",
  ].join("\n");
  writeFileSync(join(vault, "tasks", `${id} ${title}.md`), front, "utf-8");
}

function run(...args) {
  return execFileSync(process.execPath, [CHAIN, ...args, "--vault", vault], { encoding: "utf-8" });
}

function runFails(...args) {
  try {
    run(...args);
  } catch (e) {
    return `${e.stderr ?? ""}${e.stdout ?? ""}`;
  }
  throw new Error("expected a non-zero exit");
}

const taskText = (id, title) => readFileSync(join(vault, "tasks", `${id} ${title}.md`), "utf-8");
const state = () => JSON.parse(readFileSync(join(vault, "_ai", "state", "task-chain.json"), "utf-8"));

beforeEach(() => {
  vault = mkdtempSync(join(os.tmpdir(), "task-chain-"));
  mkdirSync(join(vault, "tasks"));
  mkdirSync(join(vault, "_ai"));
});

describe("preflight", () => {
  it("labels where each open predecessor sits", () => {
    seed({ id: "T-0001", title: "a" });
    seed({ id: "T-0002", title: "b", deps: ["T-0001"] });
    seed({ id: "T-0003", title: "c", deps: ["T-0009"], extra: ["confirm: true"] });
    seed({ id: "T-0009", title: "z" });
    const out = JSON.parse(run("preflight", "T-0001", "T-0002", "T-0003"));
    expect(out.tasks[1].deps).toEqual([{ id: "T-0001", status: "todo", where: "earlier" }]);
    expect(out.tasks[2].confirm).toBe(true);
    expect(out.tasks[2].problems[0]).toMatch(/outside the chain/);
  });

  it("flags blocked tasks and a predecessor that comes later", () => {
    seed({ id: "T-0001", title: "a", deps: ["T-0002"], extra: ["blocked: true"] });
    seed({ id: "T-0002", title: "b" });
    const t = JSON.parse(run("preflight", "T-0001", "T-0002")).tasks[0];
    expect(t.problems).toEqual(expect.arrayContaining(["blocked", expect.stringMatching(/comes later/)]));
  });

  it("treats review, done and missing predecessors as satisfied", () => {
    seed({ id: "T-0008", title: "h", status: "review" });
    seed({ id: "T-0007", title: "g", status: "done" });
    seed({ id: "T-0001", title: "a", deps: ["T-0008", "T-0007", "T-0404"] });
    const t = JSON.parse(run("preflight", "T-0001")).tasks[0];
    expect(t.deps).toEqual([
      { id: "T-0008", status: "review", where: "satisfied" },
      { id: "T-0007", status: "done", where: "satisfied" },
      { id: "T-0404", status: "missing", where: "satisfied" },
    ]);
    expect(t.problems).toEqual([]);
  });

  it("flags an open predecessor outside the chain and one that comes later", () => {
    seed({ id: "T-0009", title: "z", status: "doing" });
    seed({ id: "T-0003", title: "c", deps: ["T-0009"] });
    seed({ id: "T-0005", title: "e" });
    seed({ id: "T-0004", title: "d", deps: ["T-0005"] });
    const out = JSON.parse(run("preflight", "T-0003", "T-0004", "T-0005"));
    expect(out.tasks[0].problems).toContain("open predecessor outside the chain: T-0009 [doing]");
    expect(out.tasks[1].problems).toContain("predecessor T-0005 comes later in the chain");
    expect(runFails("init", "T-0003")).toMatch(/outside the chain/);
  });
});

describe("init / mark / finish", () => {
  beforeEach(() => {
    seed({ id: "T-0001", title: "a" });
    seed({ id: "T-0002", title: "b", deps: ["T-0001"] });
  });

  it("accepts a predecessor earlier in the chain and leaves depends_on alone", () => {
    run("init", "T-0001", "T-0002");
    expect(taskText("T-0002", "b")).toMatch(/depends_on: \[T-0001\]/);
    expect(state()).not.toHaveProperty("detached");
  });

  it("refuses --detach", () => {
    expect(runFails("init", "T-0001", "T-0002", "--detach", "T-0002")).toMatch(/--detach was removed/);
    expect(existsSync(join(vault, "_ai", "state", "task-chain.json"))).toBe(false);
  });

  it("finishes without touching depends_on", () => {
    run("init", "T-0001", "T-0002");
    const out = run("finish");
    expect(taskText("T-0002", "b")).toMatch(/depends_on: \[T-0001\]/);
    expect(out).not.toMatch(/restored/);
    expect(state().finished).toBe(true);
  });

  it("walks the chain and halts after a failure", () => {
    run("init", "T-0001", "T-0002");
    expect(JSON.parse(run("next")).next).toBe("T-0001");
    run("mark", "T-0001", "failed", "--note", "permission denied");
    const next = JSON.parse(run("next"));
    expect(next.next).toBeNull();
    expect(next.halted).toBe("T-0001");
  });

  it("accepts review only when the task file says review", () => {
    run("init", "T-0001", "T-0002");
    expect(runFails("mark", "T-0001", "review")).toMatch(/not review/);
    seed({ id: "T-0001", title: "a", status: "review" });
    run("mark", "T-0001", "review");
    expect(JSON.parse(run("next")).next).toBe("T-0002");
  });

  it("runs on to the next task without --merge once the first reaches review", () => {
    run("init", "T-0001", "T-0002");
    seed({ id: "T-0001", title: "a", status: "review" });
    run("mark", "T-0001", "review");
    const next = JSON.parse(run("next"));
    expect(next.next).toBe("T-0002");
    expect(next.merge).toBe(false);
    expect(next.halted).toBeUndefined();
  });

  it("refuses a chain longer than the limit", () => {
    expect(runFails("init", "T-0001", "T-0002", "--max", "1")).toMatch(/exceed the limit/);
  });

  it("records the confirm mode per task", () => {
    seed({ id: "T-0003", title: "c", extra: ["confirm: true"] });
    run("init", "T-0001", "T-0003", "--delegate", "T-0003");
    expect(state().confirm).toEqual({ "T-0003": "delegate" });
  });
});
