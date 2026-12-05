// PreToolUse hook: a session started for a task carries the project's real
// label. The parent session writes the child's title by hand, before the child
// has run `task-start`, and it drifted (`[sbr]`, `[SBR]`, the bare slug).
//
// Rewrites the title through `updatedInput` and decides nothing about
// permission. Silent once the title is right, which matters in auto mode: it
// refuses a call a hook changed and asks for it again with the changed input,
// and that retry has to pass untouched.
import { correctedTitle } from "../lib/session-name.mjs";
import { readPayload, resolveConfiguredVault } from "./lib.mjs";

try {
  const input = readPayload().tool_input;
  const vault = resolveConfiguredVault();
  const title = vault && input?.title ? correctedTitle(vault, input.title) : null;
  if (title) {
    process.stdout.write(
      JSON.stringify({
        hookSpecificOutput: {
          hookEventName: "PreToolUse",
          updatedInput: { ...input, title },
        },
      }),
    );
  }
} catch {
  // Never break a tool call over a session name.
}
process.exit(0);
