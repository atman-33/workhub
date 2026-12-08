// PreCompact hook: record what this session was asked, before the context goes.
//
// Extractive on purpose: a hook has no model to hand, and a rough note that
// exists beats a good one that was never written. It is working data, not
// knowledge, so it goes to `_ai/state/checkpoints/` — one file per session,
// rewritten each time. What is worth keeping is written back to the wiki by the
// session itself (T-1652).
import { resolveVault, readPayload } from "./lib.mjs";
import { extractPrompts, writeCheckpoint } from "./session-notes.mjs";

try {
  const vault = resolveVault();
  if (!vault) process.exit(0);

  const payload = readPayload();
  const prompts = extractPrompts(payload.transcript_path ?? "");
  if (!prompts.length) process.exit(0);

  const path = writeCheckpoint(vault, payload.session_id, prompts);
  console.error(`[workhub] checkpoint written: ${path}`);
} catch (err) {
  console.error(`[workhub] checkpoint skipped: ${err.message}`);
}
process.exit(0);
