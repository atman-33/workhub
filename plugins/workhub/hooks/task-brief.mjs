// SessionStart hook: the vault's tasks that are in progress or awaiting review.
//
// This is the whole of what a session is told about "where things stand"
// (T-1652). Knowledge is pulled from the wiki; only the live task list is
// pushed, because it is short and nobody thinks to ask for it. After a
// compaction it also points at the checkpoint written just before it.
import { existsSync } from "node:fs";
import { checkpointPath, formatTaskBrief, readTaskIndex } from "./session-notes.mjs";
import { readPayload, resolveVault } from "./lib.mjs";

try {
  const vault = resolveVault();
  if (!vault) process.exit(0);

  const payload = readPayload();
  const blocks = [formatTaskBrief(readTaskIndex(vault))];
  const checkpoint = checkpointPath(vault, payload.session_id);
  if (payload.source === "compact" && existsSync(checkpoint)) {
    blocks.push(`Checkpoint from before the compaction: ${checkpoint.replaceAll("\\", "/")}`);
  }

  const text = blocks.filter(Boolean).join("\n\n");
  if (text) {
    process.stdout.write(
      JSON.stringify({
        hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: text },
      }),
    );
  }
} catch (err) {
  // Never fail a session over a briefing.
  console.error(`[workhub] task brief skipped: ${err.message}`);
}
process.exit(0);
