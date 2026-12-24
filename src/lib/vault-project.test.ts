import { describe, expect, it } from "vitest";
import type { SharedSpace, Task, VaultProject, VaultProjectIssue } from "@/types";
import {
  SURVEY_STALE_DAYS,
  buildProjectFixPrompt,
  buildSharedSpaceSurveyPrompt,
  health,
  NO_PROJECT_FILTER,
  isSurveyStale,
  issueLabel,
  linkedRepos,
  matchesProjectFilter,
  planProjectMove,
  projectOfNotePath,
  projectNumberOfFolder,
  projectOptionsOf,
  projectSlugOfFolder,
  sortProjects,
  sortProjectsByMode,
  taskCountsByProject,
  projectNumberedLabel,
  taskProjectFilterLabel,
  unknownProjects,
  unknownTaskProjects,
} from "./vault-project";

function project(over: Partial<VaultProject> = {}): VaultProject {
  return {
    slug: "demo",
    folder: "demo",
    number: null,
    name: "Demo",
    alias: "",
    path: "C:/vault/projects/demo",
    status: "active",
    repos: [],
    summary: "",
    updated: 0,
    folders: [],
    issues: [],
    archived: false,
    pinned: false,
    order: null,
    shared: [],
    ...over,
  };
}

function sharedSpace(over: Partial<SharedSpace> = {}): SharedSpace {
  return {
    name: "design-share",
    path: "C:/vault/projects/demo/shared/design-share.md",
    title: "Design team share",
    kind: "network-drive",
    location: "//fileserver/design",
    access: "",
    direction: "read-only",
    surveyed: "2026-09-01",
    ...over,
  };
}

function issue(over: Partial<VaultProjectIssue> = {}): VaultProjectIssue {
  return { kind: "missing-file", severity: "info", target: "prd.md", ...over };
}

function task(over: Partial<Task> = {}): Task {
  return {
    id: "T-0001",
    title: "a task",
    status: "todo",
    assignee: "me",
    project: "demo",
    priority: "medium",
    model: "",
    order: null,
    due: "",
    scheduled: "",
    duration: null,
    tags: [],
    created: "2026-08-01",
    updated: "2026-08-01",
    completed: "",
    file: "C:/vault/tasks/T-0001 a task.md",
    body: "",
    archived: false,
    blocked: false,
    blocked_note: "",
    blocked_since: "",
    depends_on: [],
    confirm: false,
    worktree: false,
    ...over,
  } as Task;
}

describe("health", () => {
  it("separates warnings from notes", () => {
    const p = project({
      issues: [
        issue({ severity: "warn", kind: "missing-file", target: "README.md" }),
        issue({ severity: "warn", kind: "loose-task-note", target: "T-0042-x.md" }),
        issue({ severity: "info", kind: "missing-folder", target: "mindmaps/" }),
      ],
    });
    expect(health(p)).toEqual({ warn: 2, info: 1 });
  });

  it("reports a clean project as having nothing at all", () => {
    expect(health(project())).toEqual({ warn: 0, info: 0 });
  });
});

describe("issueLabel", () => {
  it("says what to do about a task note left loose at the project root", () => {
    expect(issueLabel(issue({ kind: "loose-task-note", target: "T-0042-x.md" }))).toBe(
      "T-0042-x.md is loose at the project root",
    );
  });

  it("names an undocumented folder as such", () => {
    expect(issueLabel(issue({ kind: "unknown-folder", target: "pbl/" }))).toBe(
      "pbl/ is not in the documented layout",
    );
  });

  it("names a malformed alias and one shared between projects", () => {
    expect(issueLabel(issue({ kind: "invalid-alias", target: "Not Valid" }))).toBe(
      "alias 'Not Valid' is not made of letters, digits and hyphens",
    );
    expect(issueLabel(issue({ kind: "duplicate-alias", target: "sbr" }))).toBe(
      "alias 'sbr' is used by more than one project",
    );
  });
});

describe("buildProjectFixPrompt", () => {
  it("is empty for a project that matches the layout", () => {
    expect(buildProjectFixPrompt(project())).toBe("");
  });

  it("lists every finding with its severity, kind and one-line wording", () => {
    const prompt = buildProjectFixPrompt(
      project({
        issues: [
          issue({ kind: "missing-file", severity: "warn", target: "README.md" }),
          issue({ kind: "unknown-folder", severity: "info", target: "pbl/" }),
        ],
      }),
    );
    expect(prompt).toContain("- [warn] missing-file: README.md — README.md is missing");
    expect(prompt).toContain(
      "- [info] unknown-folder: pbl/ — pbl/ is not in the documented layout",
    );
  });

  it("names the project and its folder", () => {
    const prompt = buildProjectFixPrompt(project({ issues: [issue()] }));
    expect(prompt).toContain('"demo"');
    expect(prompt).toContain("C:/vault/projects/demo");
  });

  it("says so when the project is archived", () => {
    const prompt = buildProjectFixPrompt(
      project({
        archived: true,
        path: "C:/vault/archive/projects/demo",
        issues: [issue()],
      }),
    );
    expect(prompt).toContain("C:/vault/archive/projects/demo");
    expect(prompt).toContain("archived");
  });

  it("forbids deleting and forbids empty scaffold folders", () => {
    const prompt = buildProjectFixPrompt(project({ issues: [issue()] }));
    expect(prompt).toContain("Never delete a file or a folder");
    expect(prompt).toContain("Do not create empty");
  });
});

describe("isSurveyStale", () => {
  const now = new Date("2026-09-05T12:00:00Z");

  it("takes a recent survey at face value", () => {
    expect(isSurveyStale("2026-09-01", now)).toBe(false);
  });

  it("flags one older than the window", () => {
    expect(isSurveyStale("2026-01-01", now)).toBe(true);
  });

  it("treats a missing or unreadable date as never checked", () => {
    expect(isSurveyStale("", now)).toBe(true);
    expect(isSurveyStale("  ", now)).toBe(true);
    expect(isSurveyStale("last spring", now)).toBe(true);
  });

  it("measures the window in days from the recorded date", () => {
    const inside = new Date(now.getTime() + (SURVEY_STALE_DAYS - 1) * 86_400_000);
    const outside = new Date(now.getTime() + (SURVEY_STALE_DAYS + 1) * 86_400_000);
    expect(isSurveyStale("2026-09-05", inside)).toBe(false);
    expect(isSurveyStale("2026-09-05", outside)).toBe(true);
  });
});

describe("prompts follow the language setting", () => {
  it("writes the fix prompt in Japanese and keeps paths and findings as they are", () => {
    const prompt = buildProjectFixPrompt(project({ issues: [issue()] }), "ja");
    expect(prompt).toContain("のレイアウトの指摘を直してください");
    expect(prompt).toContain(".claude/rules/projects.md");
    expect(prompt).not.toContain("How to handle them");
    expect(buildProjectFixPrompt(project(), "ja")).toBe("");
  });

  it("writes the survey prompt in Japanese", () => {
    const prompt = buildSharedSpaceSurveyPrompt(project(), "ja");
    expect(prompt).toContain("共有スペースを調べて");
    expect(prompt).toContain(".claude/rules/shared-space.md");
    expect(prompt).not.toContain("What matters");
  });

  it("falls back to English for English and for unknown codes", () => {
    expect(buildSharedSpaceSurveyPrompt(project(), "fr")).toContain("What matters");
    expect(buildProjectFixPrompt(project({ issues: [issue()] }), "en")).toContain(
      "How to handle them",
    );
  });
});

describe("buildSharedSpaceSurveyPrompt", () => {
  it("names the project and leaves the location for the owner to paste", () => {
    const prompt = buildSharedSpaceSurveyPrompt(project());
    expect(prompt).toContain('"demo"');
    expect(prompt).toContain("C:/vault/projects/demo");
    expect(prompt).toContain("<PASTE THE PATH OR URL HERE>");
  });

  it("asks for rules rather than a folder listing, and marks guesses", () => {
    const prompt = buildSharedSpaceSurveyPrompt(project());
    expect(prompt).toContain("RULES");
    expect(prompt).toContain("(inferred)");
    expect(prompt).toContain("Never present a guess as a rule");
  });

  it("forbids writing into the place and defaults it to read-only", () => {
    const prompt = buildSharedSpaceSurveyPrompt(project());
    expect(prompt).toContain("Write nothing into the shared space");
    expect(prompt).toContain("Default the direction to read-only");
  });

  it("lists what is already recorded so a survey does not duplicate it", () => {
    const prompt = buildSharedSpaceSurveyPrompt(
      project({
        shared: [sharedSpace(), sharedSpace({ name: "vendor", title: "Vendor drive" })],
      }),
    );
    expect(prompt).toContain("Already recorded");
    expect(prompt).toContain("Design team share — //fileserver/design (read-only)");
    expect(prompt).toContain("Vendor drive");
  });

  it("says nothing about existing spaces when there are none", () => {
    expect(buildSharedSpaceSurveyPrompt(project())).not.toContain("Already recorded");
  });

  it("still reads sensibly when a space has no location on file", () => {
    const prompt = buildSharedSpaceSurveyPrompt(
      project({ shared: [sharedSpace({ location: "" })] }),
    );
    expect(prompt).toContain("no location recorded");
  });
});

describe("taskCountsByProject", () => {
  it("counts per status and totals them", () => {
    const counts = taskCountsByProject([
      task({ project: "demo", status: "todo" }),
      task({ project: "demo", status: "doing" }),
      task({ project: "demo", status: "doing" }),
      task({ project: "other", status: "done" }),
    ]);
    expect(counts.get("demo")).toMatchObject({ todo: 1, doing: 2, total: 3 });
    expect(counts.get("other")).toMatchObject({ done: 1, total: 1 });
  });

  it("ignores tasks with no project", () => {
    expect(taskCountsByProject([task({ project: "  " })]).size).toBe(0);
  });
});

describe("unknownProjects", () => {
  it("reports task project values no folder answers to, busiest first", () => {
    const found = unknownProjects(
      [
        task({ project: "demo" }),
        task({ project: "typo-project" }),
        task({ project: "ghost" }),
        task({ project: "ghost" }),
      ],
      [project()],
    );
    expect(found.map((u) => u.project)).toEqual(["ghost", "typo-project"]);
    expect(found[0].counts.total).toBe(2);
  });

  it("treats a case difference as unknown — that is the typo being looked for", () => {
    const found = unknownProjects([task({ project: "Demo" })], [project({ slug: "demo" })]);
    expect(found.map((u) => u.project)).toEqual(["Demo"]);
  });
});

describe("linkedRepos", () => {
  const repos = [
    { path: "C:/repos/multi-agent-ff15-vscode", name: "multi-agent-ff15-vscode" },
    { path: "C:/repos/workhub", name: "workhub" },
  ];

  it("matches a stored path regardless of separators and trailing slash", () => {
    const p = project({ repos: ["C:\\repos\\workhub\\"] });
    expect(linkedRepos(p, repos)[0].repo?.name).toBe("workhub");
  });

  it("falls back to the repo name, which is how a hand-written link reads", () => {
    const p = project({ repos: ["multi-agent-ff15-vscode"] });
    expect(linkedRepos(p, repos)[0].repo?.path).toBe("C:/repos/multi-agent-ff15-vscode");
  });

  it("keeps file order, so the first entry stays the project's default", () => {
    const p = project({ repos: ["workhub", "multi-agent-ff15-vscode"] });
    expect(linkedRepos(p, repos).map((l) => l.repo?.name)).toEqual([
      "workhub",
      "multi-agent-ff15-vscode",
    ]);
  });

  // Dropping it would render a stale link as "no repository", which hides the
  // one thing the screen has to report.
  it("keeps an entry naming a repo that is gone, resolved to null", () => {
    const links = linkedRepos(project({ repos: ["C:/repos/deleted"] }), repos);
    expect(links).toEqual([{ entry: "C:/repos/deleted", repo: null }]);
  });

  it("is empty for an unset link", () => {
    expect(linkedRepos(project({ repos: [] }), repos)).toEqual([]);
    expect(linkedRepos(project({ repos: ["  "] }), repos)).toEqual([]);
  });
});

describe("projectOfNotePath", () => {
  it("reads the slug out of a note path, either separator", () => {
    expect(projectOfNotePath("C:/vault/projects/demo/schedules/plan.md")).toBe("demo");
    expect(projectOfNotePath("C:\\vault\\projects\\demo\\mindmaps\\ideas.md")).toBe("demo");
  });

  it("takes the last `projects` segment, so a vault called projects still works", () => {
    expect(projectOfNotePath("C:/projects/vault/projects/demo/mindmaps/a.md")).toBe("demo");
  });

  it("returns nothing for a path outside a project", () => {
    expect(projectOfNotePath("")).toBe("");
    expect(projectOfNotePath("C:/vault/tasks/T-0001 a.md")).toBe("");
  });

  // The backend reports slugs, so a folder name here matches nothing in the
  // picker's list — and the two effects that compare them clear and reopen the
  // same note until React aborts the render (T-0284).
  it("drops a numbered folder's sort prefix", () => {
    expect(projectOfNotePath("C:/vault/projects/0010-workhub/schedules/plan.md")).toBe("workhub");
    expect(projectOfNotePath("C:\\vault\\projects\\0010-workhub\\mindmaps\\a.md")).toBe("workhub");
  });
});

describe("projectSlugOfFolder", () => {
  // The same cases as `parse_project_folder`'s Rust test, so the two copies of
  // the rule cannot drift apart.
  it("strips a well-formed 4-digit prefix and nothing else", () => {
    expect(projectSlugOfFolder("0010-workhub")).toBe("workhub");
    expect(projectSlugOfFolder("workhub")).toBe("workhub");
    expect(projectSlugOfFolder("0010-0020-workhub")).toBe("0020-workhub");
    expect(projectSlugOfFolder("123-workhub")).toBe("123-workhub");
    expect(projectSlugOfFolder("00010-workhub")).toBe("00010-workhub");
    expect(projectSlugOfFolder("0010workhub")).toBe("0010workhub");
  });

  it("leaves a bare prefix alone — a folder is never only its number", () => {
    expect(projectSlugOfFolder("0010-")).toBe("0010-");
    expect(projectSlugOfFolder("")).toBe("");
  });
});

describe("projectNumberOfFolder", () => {
  // The mirror of `projectSlugOfFolder`: whatever that strips, this returns.
  it("returns the prefix exactly where the slug rule strips one", () => {
    expect(projectNumberOfFolder("0010-workhub")).toBe("0010");
    expect(projectNumberOfFolder("0010-0020-workhub")).toBe("0010");
  });

  it("returns nothing for a folder the slug rule leaves whole", () => {
    expect(projectNumberOfFolder("workhub")).toBe("");
    expect(projectNumberOfFolder("123-workhub")).toBe("");
    expect(projectNumberOfFolder("00010-workhub")).toBe("");
    expect(projectNumberOfFolder("0010workhub")).toBe("");
    expect(projectNumberOfFolder("0010-")).toBe("");
    expect(projectNumberOfFolder("")).toBe("");
  });
});

describe("projectNumberedLabel", () => {
  const folders = { workhub: "0010-workhub", demo: "demo" };

  it("draws the folder number beside the slug", () => {
    expect(projectNumberedLabel("workhub", folders)).toBe("0010 workhub");
  });

  it("leaves a slug whose folder has no number undecorated", () => {
    expect(projectNumberedLabel("demo", folders)).toBe("demo");
  });

  it("falls back to the bare slug when the folder is unknown", () => {
    expect(projectNumberedLabel("missing", folders)).toBe("missing");
  });
});

describe("taskProjectFilterLabel", () => {
  const folders = { "sato-retirement-gift": "0150-sato-retirement-gift", demo: "demo" };
  const known = new Set(["sato-retirement-gift", "demo"]);

  it("decorates a known slug with its folder number", () => {
    expect(taskProjectFilterLabel("sato-retirement-gift", folders, known)).toBe(
      "0150 sato-retirement-gift",
    );
  });

  it("leaves a known slug without a number undecorated", () => {
    expect(taskProjectFilterLabel("demo", folders, known)).toBe("demo");
  });

  it("marks an unknown value so it cannot pose as a project", () => {
    expect(taskProjectFilterLabel("0150-sato-retirement-gift", folders, known)).toBe(
      "0150-sato-retirement-gift (unregistered)",
    );
  });
});

describe("unknownTaskProjects", () => {
  const known = new Set(["demo"]);
  const tasks = [
    task({ id: "T-1", project: "demo" }),
    task({ id: "T-2", project: "typo" }),
    task({ id: "T-3", project: "gone", archived: true }),
    task({ id: "T-4", project: "" }),
  ];

  it("lists unknown values of active tasks only while archive is hidden", () => {
    expect(unknownTaskProjects(tasks, known, false)).toEqual(["typo"]);
  });

  it("includes archive-only values when archived tasks are shown", () => {
    expect(unknownTaskProjects(tasks, known, true)).toEqual(["gone", "typo"]);
  });

  it("keeps the currently selected value even if only archived tasks carry it", () => {
    expect(unknownTaskProjects(tasks, known, false, "gone")).toEqual(["gone", "typo"]);
  });
});

describe("sortProjects", () => {
  it("puts pins first, then explicit order, then the never-dragged", () => {
    const list = [
      project({ slug: "delta" }),
      project({ slug: "alpha", order: 2 }),
      project({ slug: "charlie", pinned: true }),
      project({ slug: "bravo", order: 1 }),
    ];
    expect(sortProjects(list).map((p) => p.slug)).toEqual([
      "charlie",
      "bravo",
      "alpha",
      "delta",
    ]);
  });

  it("sorts archived projects last whatever their pin says", () => {
    const list = [
      project({ slug: "old", archived: true, pinned: true, order: 0 }),
      project({ slug: "new" }),
    ];
    expect(sortProjects(list).map((p) => p.slug)).toEqual(["new", "old"]);
  });

  it("does not mutate the array it is given", () => {
    const list = [project({ slug: "b" }), project({ slug: "a" })];
    sortProjects(list);
    expect(list.map((p) => p.slug)).toEqual(["b", "a"]);
  });
});

describe("sortProjectsByMode", () => {
  it("in name mode, sorts numbered folders by their number, unnumbered ones after", () => {
    const list = [
      project({ slug: "b", folder: "0020-b", number: 20 }),
      project({ slug: "legacy", folder: "legacy", number: null }),
      project({ slug: "a", folder: "0010-a", number: 10 }),
    ];
    expect(sortProjectsByMode(list, "name").map((p) => p.slug)).toEqual([
      "a",
      "b",
      "legacy",
    ]);
  });

  it("in name mode, unnumbered folders still sort alphabetically among themselves", () => {
    const list = [
      project({ slug: "zeta", folder: "zeta", number: null }),
      project({ slug: "alpha", folder: "alpha", number: null }),
    ];
    expect(sortProjectsByMode(list, "name").map((p) => p.slug)).toEqual([
      "alpha",
      "zeta",
    ]);
  });

  it("keeps pinned-first and archived-last in both modes", () => {
    const list = [
      project({ slug: "old", folder: "0005-old", number: 5, archived: true, pinned: true }),
      project({ slug: "b", folder: "0020-b", number: 20 }),
      project({ slug: "a", folder: "0010-a", number: 10, pinned: true }),
    ];
    expect(sortProjectsByMode(list, "name").map((p) => p.slug)).toEqual([
      "a",
      "b",
      "old",
    ]);
  });

  it("order mode is unchanged — the same as sortProjects", () => {
    const list = [
      project({ slug: "b", order: 2 }),
      project({ slug: "a", order: 1 }),
    ];
    expect(sortProjectsByMode(list, "order")).toEqual(sortProjects(list));
  });
});

describe("planProjectMove", () => {
  /** Three projects at 1, 2, 3 — the shape a group settles into. */
  const group = () => [
    project({ slug: "a", order: 1 }),
    project({ slug: "b", order: 2 }),
    project({ slug: "c", order: 3 }),
  ];

  it("writes only the dragged project, at the midpoint of its neighbours", () => {
    expect(planProjectMove(group(), "c", 1, false)).toEqual([
      { slug: "c", pinned: false, order: 1.5 },
    ]);
  });

  it("extends past the ends rather than renumbering", () => {
    expect(planProjectMove(group(), "c", 0, false)).toEqual([
      { slug: "c", pinned: false, order: 0 },
    ]);
    expect(planProjectMove(group(), "a", 3, false)).toEqual([
      { slug: "a", pinned: false, order: 4 },
    ]);
  });

  it("writes nothing when the project is dropped where it already is", () => {
    expect(planProjectMove(group(), "b", 1, false)).toEqual([]);
    // Dropping onto the gap just below its own row is the same position.
    expect(planProjectMove(group(), "b", 2, false)).toEqual([]);
  });

  it("carries the destination group's pin onto the dragged project", () => {
    const pinnedGroup = [project({ slug: "p", pinned: true, order: 1 })];
    expect(planProjectMove(pinnedGroup, "x", 1, true)).toEqual([
      { slug: "x", pinned: true, order: 2 },
    ]);
  });

  it("moves a project into an empty group", () => {
    expect(planProjectMove([], "x", 0, true)).toEqual([
      { slug: "x", pinned: true, order: 1 },
    ]);
  });

  it("separates rows that never carried an order of their own", () => {
    const fresh = [
      project({ slug: "a" }),
      project({ slug: "b" }),
      project({ slug: "c" }),
    ];
    expect(planProjectMove(fresh, "c", 1, false)).toEqual([
      { slug: "c", pinned: false, order: 1.5 },
    ]);
  });

  it("renumbers the whole group when the midpoint has nowhere to land", () => {
    const collided = [
      project({ slug: "a", order: 1 }),
      project({ slug: "b", order: 1 }),
      project({ slug: "c", order: 5 }),
    ];
    expect(planProjectMove(collided, "c", 1, false)).toEqual([
      { slug: "a", pinned: false, order: 1 },
      { slug: "c", pinned: false, order: 2 },
      { slug: "b", pinned: false, order: 3 },
    ]);
  });
});

describe("projectOptionsOf", () => {
  it("lists slugs in folder order with their folders", () => {
    const out = projectOptionsOf([
      project({ slug: "workhub", folder: "0020-workhub" }),
      project({ slug: "demo", folder: "0010-demo" }),
    ]);
    expect(out.slugs).toEqual(["demo", "workhub"]);
    expect(out.folders).toEqual({ demo: "0010-demo", workhub: "0020-workhub" });
  });

  it("collapses duplicate-slug folders to one option", () => {
    const out = projectOptionsOf([
      project({ slug: "test", folder: "0010-test" }),
      project({ slug: "test", folder: "0020-test" }),
    ]);
    expect(out.slugs).toEqual(["test"]);
  });
});

describe("matchesProjectFilter", () => {
  it("passes everything when the filter is empty", () => {
    expect(matchesProjectFilter({ project: "workhub" }, "")).toBe(true);
    expect(matchesProjectFilter({ project: "" }, "")).toBe(true);
  });

  it("selects only tasks without a project for the no-project value", () => {
    expect(matchesProjectFilter({ project: "" }, NO_PROJECT_FILTER)).toBe(true);
    expect(matchesProjectFilter({ project: "workhub" }, NO_PROJECT_FILTER)).toBe(false);
  });

  it("compares slugs exactly otherwise", () => {
    expect(matchesProjectFilter({ project: "workhub" }, "workhub")).toBe(true);
    expect(matchesProjectFilter({ project: "other" }, "workhub")).toBe(false);
    expect(matchesProjectFilter({ project: "" }, "workhub")).toBe(false);
  });
});
