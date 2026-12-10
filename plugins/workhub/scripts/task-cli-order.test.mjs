/**
 * `task-cli reorder` / `move`: manual position inside a status column, the
 * same `order` number the app's kanban writes.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it } from "vitest";

const CLI = fileURLToPath(new URL("./task-cli.mjs", import.meta.url));

let vault;

function seed({ id, status = "todo", order, deps }) {
  const front = [
    "---",
    `id: ${id}`,
    `title: ${id} title`,
    `status: ${status}`,
    "assignee: me",
    "project: ",
    "priority: medium",
    ...(order === undefined ? [] : [`order: ${order}`]),
    "due: ",
    "tags: []",
    ...(deps ? [`depends_on: [${deps.join(", ")}]`] : []),
    "created: 2026-01-01",
    "updated: 2026-01-01",
    "---",
    "",
    "## Description",
    "",
    "kept as is",
    "",
  ].join("\n");
  writeFileSync(join(vault, "tasks", `${id} ${id} title.md`), front, "utf-8");
}

function run(...args) {
  return execFileSync(process.execPath, [CLI, ...args, "--vault", vault], { encoding: "utf-8" });
}

function runFail(...args) {
  return spawnSync(process.execPath, [CLI, ...args, "--vault", vault], { encoding: "utf-8" });
}

function orders() {
  const index = JSON.parse(readFileSync(join(vault, "_ai", "index", "tasks.json"), "utf-8"));
  return Object.fromEntries(index.map((t) => [t.id, t.order]));
}

function raw(id) {
  return readFileSync(join(vault, "tasks", `${id} ${id} title.md`), "utf-8");
}

beforeEach(() => {
  vault = mkdtempSync(join(os.tmpdir(), "task-cli-order-"));
  mkdirSync(join(vault, "tasks"), { recursive: true });
  mkdirSync(join(vault, "_ai"), { recursive: true });
});

describe("reorder", () => {
  it("puts the listed tasks first, in that order, and numbers the column", () => {
    seed({ id: "T-0001", order: 1 });
    seed({ id: "T-0002", order: 2 });
    seed({ id: "T-0003", order: 3 });
    run("reorder", "T-0003", "T-0001");
    expect(orders()).toEqual({ "T-0003": 1, "T-0001": 2, "T-0002": 3 });
  });

  it("orders unordered tasks after the listed ones, by id", () => {
    seed({ id: "T-0001" });
    seed({ id: "T-0002" });
    seed({ id: "T-0003" });
    run("reorder", "T-0002");
    expect(orders()).toEqual({ "T-0002": 1, "T-0001": 2, "T-0003": 3 });
  });

  it("keeps each status column apart when ids are mixed", () => {
    seed({ id: "T-0001", status: "todo", order: 1 });
    seed({ id: "T-0002", status: "todo", order: 2 });
    seed({ id: "T-0003", status: "review", order: 1 });
    seed({ id: "T-0004", status: "review", order: 2 });
    run("reorder", "T-0002", "T-0004");
    expect(orders()).toEqual({ "T-0002": 1, "T-0001": 2, "T-0004": 1, "T-0003": 2 });
  });

  it("keeps the body and leaves `updated` alone", () => {
    seed({ id: "T-0001", order: 2 });
    seed({ id: "T-0002", order: 1 });
    run("reorder", "T-0001");
    const text = raw("T-0001");
    expect(text).toContain("kept as is");
    expect(text).toContain("updated: 2026-01-01");
  });

  it("does not rewrite a file whose order is already right", () => {
    seed({ id: "T-0001", order: 1 });
    seed({ id: "T-0002", order: 2 });
    expect(run("reorder", "T-0001", "T-0002")).toContain("0 file(s) written");
  });

  it("warns when a task is placed before its predecessor, but still writes", () => {
    seed({ id: "T-0001", order: 1 });
    seed({ id: "T-0002", order: 2, deps: ["T-0001"] });
    const r = runFail("reorder", "T-0002", "T-0001");
    expect(r.status).toBe(0);
    expect(r.stderr).toContain("T-0002 is ordered before T-0001");
    expect(orders()).toEqual({ "T-0002": 1, "T-0001": 2 });
  });

  it("refuses an unknown or repeated id", () => {
    seed({ id: "T-0001", order: 1 });
    expect(runFail("reorder", "T-0009").status).toBe(1);
    expect(runFail("reorder", "T-0001", "T-0001").status).toBe(1);
    expect(runFail("reorder").status).toBe(1);
  });
});

describe("move", () => {
  it("writes only the moved file when there is room between neighbours", () => {
    seed({ id: "T-0001", order: 1 });
    seed({ id: "T-0002", order: 2 });
    seed({ id: "T-0003", order: 3 });
    expect(run("move", "T-0003", "--before", "T-0002")).toContain("1 file(s) written");
    expect(orders()).toEqual({ "T-0001": 1, "T-0002": 2, "T-0003": 1.5 });
  });

  it("moves to the very top and the very bottom", () => {
    seed({ id: "T-0001", order: 1 });
    seed({ id: "T-0002", order: 2 });
    seed({ id: "T-0003", order: 3 });
    run("move", "T-0003", "--before", "T-0001");
    expect(orders()["T-0003"]).toBeLessThan(1);
    run("move", "T-0003", "--after", "T-0002");
    expect(orders()["T-0003"]).toBeGreaterThan(2);
  });

  it("renumbers the column when a neighbour has no order", () => {
    seed({ id: "T-0001" });
    seed({ id: "T-0002" });
    seed({ id: "T-0003" });
    run("move", "T-0003", "--before", "T-0001");
    expect(orders()).toEqual({ "T-0003": 1, "T-0001": 2, "T-0002": 3 });
  });

  it("refuses a different status, itself, or a missing/duplicate position flag", () => {
    seed({ id: "T-0001", status: "todo", order: 1 });
    seed({ id: "T-0002", status: "review", order: 1 });
    expect(runFail("move", "T-0001", "--before", "T-0002").status).toBe(1);
    expect(runFail("move", "T-0001", "--before", "T-0001").status).toBe(1);
    expect(runFail("move", "T-0001").status).toBe(1);
    expect(runFail("move", "T-0001", "--before", "T-0002", "--after", "T-0002").status).toBe(1);
  });
});
