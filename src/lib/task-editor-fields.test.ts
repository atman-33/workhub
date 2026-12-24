import { describe, expect, it } from "vitest";
import {
  backlogOptionDetails,
  draftFromTask,
  fieldsFromDraft,
  mergeExternalTask,
  projectOptionDetails,
  type TaskDraft,
} from "./task-editor-fields";
import type { BacklogItem, Task } from "@/types";

const TASK: Task = {
  id: "T-0001",
  title: "A task",
  status: "todo",
  assignee: "me",
  project: "workhub",
  backlog: "",
  priority: "medium",
  model: "",
  order: null,
  due: "2026-08-31",
  scheduled: "",
  duration: null,
  tags: ["one", "two"],
  archived: false,
  confirm: false,
  worktree: false,
  blocked: false,
  blocked_note: "",
  blocked_since: "",
  depends_on: [],
  created: "2026-08-30",
  updated: "2026-08-30",
  completed: "",
  file: "tasks/T-0001 A task.md",
  body: "## Description\n\nThe body.\n",
};

const DRAFT: TaskDraft = draftFromTask(TASK);

describe("fieldsFromDraft", () => {
  it("without a dirty set, maps every frontmatter field for create", () => {
    const fields = fieldsFromDraft(DRAFT);
    expect(Object.keys(fields).sort()).toEqual(
      [
        "assignee",
        "backlog",
        "blocked",
        "blockedNote",
        "blockedSince",
        "confirm",
        "dependsOn",
        "due",
        "duration",
        "model",
        "priority",
        "project",
        "scheduled",
        "status",
        "tags",
        "title",
        "worktree",
      ].sort(),
    );
    expect(fields).toMatchObject({
      title: "A task",
      status: "todo",
      due: "2026-08-31",
      tags: ["one", "two"],
    });
  });

  it("with a dirty set, carries only the touched fields", () => {
    const fields = fieldsFromDraft(DRAFT, new Set(["title", "status"]));
    expect(Object.keys(fields).sort()).toEqual(["status", "title"]);
    expect(fields).toEqual({ title: "A task", status: "todo" });
  });

  it("never leaks the body draft (content) into the frontmatter fields", () => {
    const fields = fieldsFromDraft(DRAFT, new Set(["content", "title"]));
    expect(Object.keys(fields)).toEqual(["title"]);
  });

  it("splits and trims the comma-separated tags", () => {
    expect(fieldsFromDraft({ ...DRAFT, tags: " a , b ,, " }).tags).toEqual(["a", "b"]);
    expect(fieldsFromDraft({ ...DRAFT, tags: " , " }).tags).toEqual([]);
  });
});

describe("mergeExternalTask", () => {
  it("keeps dirty fields and takes the rest from the fresh snapshot", () => {
    const edited: TaskDraft = { ...DRAFT, title: "Typed title", content: "Typed text" };
    const fresh: TaskDraft = { ...DRAFT, status: "doing", title: "Board title" };
    const merged = mergeExternalTask(edited, fresh, new Set(["title", "content"]));
    expect(merged).toEqual({
      ...edited,
      status: "doing",
      // The board's title is ignored: the user is mid-edit on it.
      title: "Typed title",
      content: "Typed text",
    });
  });

  it("returns null when nothing outside the dirty set changed", () => {
    const fresh: TaskDraft = { ...DRAFT, title: "Changed where dirty" };
    expect(mergeExternalTask(DRAFT, fresh, new Set(["title"]))).toBeNull();
  });

  it("picks up every untouched field that moved, including the body draft", () => {
    const fresh: TaskDraft = { ...DRAFT, status: "review", content: "New body" };
    expect(mergeExternalTask(DRAFT, fresh, new Set())).toEqual({
      ...DRAFT,
      status: "review",
      content: "New body",
    });
  });
});

describe("backlogOptionDetails", () => {
  const item = (id: string, title: string, status: string): BacklogItem => ({
    id,
    title,
    status,
    folder: false,
  });

  it("maps each item's title and status onto its id", () => {
    expect(backlogOptionDetails([item("B-007", "Mindmap", "doing")])).toEqual({
      "B-007": { label: "Mindmap", meta: "doing" },
    });
  });

  it("omits a status the entry note does not state", () => {
    expect(backlogOptionDetails([item("B-009", "Picker labels", "")])).toEqual({
      "B-009": { label: "Picker labels" },
    });
  });

  it("skips an item with nothing to draw", () => {
    expect(backlogOptionDetails([item("B-010", "  ", "")])).toEqual({});
  });
});

describe("projectOptionDetails", () => {
  it("draws each project's sort number beside its slug", () => {
    expect(
      projectOptionDetails({ workhub: "0010-workhub", "life-hub": "0020-life-hub" }),
    ).toEqual({
      workhub: { label: "0010" },
      "life-hub": { label: "0020" },
    });
  });

  it("skips a project whose folder carries no number", () => {
    expect(projectOptionDetails({ workhub: "workhub" })).toEqual({});
  });
});
