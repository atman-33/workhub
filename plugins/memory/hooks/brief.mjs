// SessionStart hook: warn when memory has stopped recording.
//
// Silent when it is healthy, when the engine was never set up, when memory is
// switched off for Claude Code, or outside the vault. An engine set up by a
// different plugin version is reported too: every memory hook stands down until
// `memory-setup` runs again, and a plugin update used to switch memory off
// without anyone noticing (T-0385).
//
// Nothing else is pushed from here (T-1652): tasks in progress come from the
// workhub plugin, knowledge is pulled from the wiki.
import { readPayload } from "../lib/hook-input.mjs";

try {
  const paths = await import("../engine/lib/paths.mjs");
  if (!paths.memoryEnabled("claude_code")) process.exit(0);

  const vault = paths.resolveVaultForHook();
  if (!vault) process.exit(0);

  const status = paths.markerStatus();
  if (status.state === "stale") {
    console.log(paths.staleEngineNotice(status.installed));
    process.exit(0);
  }
  if (status.state !== "ok") process.exit(0);

  readPayload();
  const { buildBrief } = await import("../engine/lib/brief.mjs");
  const text = buildBrief(vault);
  if (text) console.log(text);
} catch (err) {
  // Never fail a session over a memory problem.
  console.error(`[workhub-memory] brief skipped: ${err.message}`);
}
process.exit(0);
