import { describe, expect, it } from "vitest";
import { translate } from "@/lib/i18n";
import {
  dependencyCandidates,
  isDependencySatisfied,
  unresolvedDeps,
  wouldCreateCycle,
} from "@/lib/task-dependencies";
import type { Task } from "@/types";

function task(id: string, status: Task["status"], depends_on: string[] = []): Task {
  return {
    id,
    title: `title ${id}`,
    status,
    assignee: "me",
    project: "",
    backlog: "",
    priority: "medium",
    model: "",
    order: null,
    due: "",
    scheduled: "",
    duration: null,
    tags: [],
    archived: false,
    confirm: false,
    worktree: false,
    blocked: false,
    blocked_note: "",
    blocked_since: "",
    depends_on,
    created: "2026-10-01",
    updated: "2026-10-01",
    completed: "",
    file: `tasks/${id}.md`,
    body: "",
  };
}

describe("unresolvedDeps", () => {
  it("lists predecessors that are neither review nor done, in order", () => {
    const all = [
      task("T-1", "doing"),
      task("T-2", "review"),
      task("T-3", "done"),
      task("T-5", "todo"),
      task("T-6", "inbox"),
    ];
    const waiting = task("T-9", "todo", ["T-1", "T-2", "T-3", "T-5", "T-6", "T-404"]);
    expect(unresolvedDeps(waiting, all).map((t) => t.id)).toEqual(["T-1", "T-5", "T-6"]);
  });

  it("clears itself once every predecessor is review or done", () => {
    const all = [task("T-1", "review"), task("T-2", "done")];
    expect(unresolvedDeps(task("T-3", "todo", ["T-1", "T-2"]), all)).toEqual([]);
  });

  it("judges an archived predecessor by its status", () => {
    const all = [
      { ...task("T-1", "doing"), archived: true },
      { ...task("T-2", "review"), archived: true },
    ];
    expect(unresolvedDeps(task("T-3", "todo", ["T-1", "T-2"]), all).map((t) => t.id)).toEqual([
      "T-1",
    ]);
  });

  it("ignores an id that matches no task", () => {
    expect(unresolvedDeps(task("T-2", "todo", ["T-404"]), [])).toEqual([]);
  });

  it("is empty for a task with no predecessors", () => {
    expect(unresolvedDeps(task("T-1", "todo"), [task("T-2", "doing")])).toEqual([]);
  });

  // The display layer only lists predecessors; whether a `done` task may be
  // launched is the backend's call (`check_startable` in tasks.rs refuses it).
  // The call sites skip a `done` task themselves, so this must stay a pure
  // status check with no special case for the task's own status.
  it("does not look at the task's own status", () => {
    const all = [task("T-1", "doing")];
    expect(unresolvedDeps(task("T-2", "done", ["T-1"]), all).map((t) => t.id)).toEqual(["T-1"]);
  });
});

describe("isDependencySatisfied", () => {
  it("treats review and done as satisfied and the rest as open", () => {
    expect(isDependencySatisfied("review")).toBe(true);
    expect(isDependencySatisfied("done")).toBe(true);
    expect(isDependencySatisfied("inbox")).toBe(false);
    expect(isDependencySatisfied("todo")).toBe(false);
    expect(isDependencySatisfied("doing")).toBe(false);
  });
});

describe("dependency wording", () => {
  it("names review or done in both languages", () => {
    expect(translate("en", "task.dependency.waitingTooltip")).toBe(
      "Cannot start until these tasks reach Review or Done:",
    );
    expect(translate("ja", "task.dependency.waitingTooltip")).toBe(
      "次のタスクがレビューか完了になるまで着手できません:",
    );
    expect(translate("en", "task.dependency.startTitle")).toBe(
      "Predecessor tasks have not reached Review",
    );
    expect(translate("ja", "task.dependency.startTitle")).toBe(
      "先行タスクがまだレビューに達していません",
    );
    expect(translate("en", "task.dependency.startDescription", { id: "T-1" })).toBe(
      "T-1 depends on tasks that have not reached Review or Done yet. Starting it now skips that order.",
    );
    expect(translate("ja", "task.dependency.startDescription", { id: "T-1" })).toBe(
      "T-1 は、まだレビューにも完了にもなっていない先行タスクに依存しています。いま着手すると、その順序を飛ばすことになります。",
    );
    expect(translate("en", "taskEditor.field.dependsOnDescription")).toBe(
      "Tasks that must reach Review or Done before this one can start. Clears by itself when they do.",
    );
    expect(translate("ja", "taskEditor.field.dependsOnDescription")).toBe(
      "このタスクの着手前にレビューか完了になっている必要があるタスク。そうなると自動で解消されます。",
    );
  });
});

describe("wouldCreateCycle", () => {
  const all = [task("T-1", "todo"), task("T-2", "todo", ["T-1"]), task("T-3", "todo", ["T-2"])];

  it("refuses a self reference", () => {
    expect(wouldCreateCycle("T-1", ["T-1"], all)).toBe(true);
  });

  it("refuses a two-step and a three-step loop", () => {
    expect(wouldCreateCycle("T-1", ["T-2"], all)).toBe(true);
    expect(wouldCreateCycle("T-1", ["T-3"], all)).toBe(true);
  });

  it("treats an id that matches no task as the end of a branch", () => {
    expect(wouldCreateCycle("T-4", ["T-404"], all)).toBe(false);
    expect(wouldCreateCycle("T-4", [], all)).toBe(false);
  });

  it("allows a chain and a diamond", () => {
    expect(wouldCreateCycle("T-3", ["T-1", "T-2"], all)).toBe(false);
    expect(wouldCreateCycle("T-4", ["T-3"], all)).toBe(false);
  });
});

describe("dependencyCandidates", () => {
  it("leaves out itself, current predecessors and anything that would close a loop", () => {
    const all = [
      task("T-1", "todo"),
      task("T-2", "todo", ["T-1"]),
      task("T-3", "todo", ["T-2"]),
      task("T-4", "todo"),
    ];
    // T-1 may not depend on T-2/T-3 (loop) or itself; T-4 is free.
    expect(dependencyCandidates("T-1", [], all).map((t) => t.id)).toEqual(["T-4"]);
    expect(dependencyCandidates("T-4", ["T-1"], all).map((t) => t.id)).toEqual(["T-2", "T-3"]);
  });
});

describe("hand-written cycles", () => {
  const loop = [task("T-1", "todo", ["T-2"]), task("T-2", "todo", ["T-1"])];

  it("unresolvedDeps terminates and reports the other half of the loop", () => {
    expect(unresolvedDeps(loop[0], loop).map((t) => t.id)).toEqual(["T-2"]);
  });

  it("wouldCreateCycle terminates on an existing loop", () => {
    expect(wouldCreateCycle("T-9", ["T-1"], loop)).toBe(false);
  });
});
