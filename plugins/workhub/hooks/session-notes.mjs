// The two things the SessionStart and PreCompact hooks share: the list of live
// tasks, and the pre-compaction checkpoint file.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { readMarker, sessionKey } from "../lib/session-marker.mjs";
import { resolveAiStateDir } from "./lib.mjs";

/** How many tasks of one status the brief lists before it only counts them. */
const MAX_PER_STATUS = 10;

/** `_ai/index/tasks.json`, or [] when there is no readable index. */
export function readTaskIndex(vault) {
  try {
    const index = JSON.parse(readFileSync(join(vault, "_ai", "index", "tasks.json"), "utf8"));
    return Array.isArray(index) ? index : [];
  } catch {
    return [];
  }
}

/** The tasks in progress and awaiting review, or "" when there are none. */
export function formatTaskBrief(tasks) {
  const lines = [];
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

export function checkpointPath(vault, sessionId) {
  return join(resolveAiStateDir(vault), "checkpoints", `${sessionKey(sessionId)}.md`);
}

/** The last few things the owner said, from a Claude Code transcript. */
export function extractPrompts(transcriptPath, { turns = 6 } = {}) {
  if (!transcriptPath || !existsSync(transcriptPath)) return [];
  const prompts = [];
  for (const line of readFileSync(transcriptPath, "utf8").split(/\r?\n/)) {
    if (!line.trim()) continue;
    try {
      const entry = JSON.parse(line);
      // Skill bodies and other generated turns are flagged as meta.
      if (entry.type !== "user" || entry.isMeta || entry.isCompactSummary) continue;
      const content = entry.message?.content;
      const text =
        typeof content === "string"
          ? content
          : Array.isArray(content)
            ? content
                .filter((p) => p?.type === "text")
                .map((p) => p.text)
                .join("\n")
            : "";
      // Hook output and command expansions arrive as user turns too.
      if (!text.trim() || text.startsWith("<")) continue;
      prompts.push(text.replace(/\s+/g, " ").trim().slice(0, 300));
    } catch {
      // A torn line at the end of a live transcript.
    }
  }
  return prompts.slice(-turns);
}

/** Write or rewrite this session's checkpoint. Returns its path. */
export function writeCheckpoint(vault, sessionId, prompts, now = new Date()) {
  const path = checkpointPath(vault, sessionId);
  const task = readMarker(vault, sessionKey(sessionId))?.id ?? "";
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(
    path,
    [
      `# Checkpoint${task ? ` (${task})` : ""}`,
      "",
      `Written before a context compaction, ${now.toISOString()}.`,
      "",
      "## Recent prompts",
      "",
      ...prompts.map((p) => `- ${p}`),
      "",
    ].join("\n"),
  );
  return path;
}
