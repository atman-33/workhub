// OpenCode adapter for the workhub live-task brief.
//
// Mirrors plugins/workhub/hooks/task-brief.mjs — keep the two sides
// behaviorally aligned: the vault's `doing` and `review` tasks, once per
// session. OpenCode has no SessionStart, so they ride the first prompt.
import { Plugin } from "@opencode/plugin";
import { isChildSession, normalizePath, safeReadText } from "./lib/project-context-core.ts";
import { join } from "node:path";

const MAX_PER_STATUS = 10;

interface IndexedTask {
  id: string;
  title: string;
  status: string;
  project?: string;
  archived?: boolean;
}

function formatTaskBrief(workspaceRoot: string): string {
  let tasks: IndexedTask[];
  try {
    tasks = JSON.parse(safeReadText(join(workspaceRoot, "_ai", "index", "tasks.json")) || "[]");
  } catch {
    return "";
  }
  if (!Array.isArray(tasks)) return "";
  const lines: string[] = [];
  for (const status of ["doing", "review"]) {
    const hits = tasks.filter((t) => t.status === status && !t.archived);
    if (!hits.length) continue;
    lines.push(`${status}:`);
    for (const task of hits.slice(0, MAX_PER_STATUS)) {
      const project = task.project ? ` [${task.project}]` : "";
      lines.push(`- ${task.id}${project} ${task.title}`);
    }
    const more = hits.length - MAX_PER_STATUS;
    if (more > 0) lines.push(`- (${more} more)`);
  }
  return lines.length ? ["<active-tasks>", ...lines, "</active-tasks>"].join("\n") : "";
}

export default Plugin.define({
  id: "active-tasks",
  async setup(ctx) {
    const workspaceRoot = normalizePath(ctx.location.directory);
    const injected = new Set<string>();
    const childCache = new Map<string, boolean>();

    await ctx.session.hook("prompt", async (event) => {
      if (injected.has(event.sessionID)) return;
      if (await isChildSession(ctx, event.sessionID, childCache)) return;
      injected.add(event.sessionID);

      const brief = formatTaskBrief(workspaceRoot);
      if (brief) event.prompt.text = `${brief}\n\n${event.prompt.text}`;
    });
  },
});
