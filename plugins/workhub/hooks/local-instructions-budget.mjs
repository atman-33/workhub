// SessionStart hook: warn when the vault's CLAUDE.local.md outgrows its budget.
//
// The file is loaded into every session of the vault and agents are told to
// record standing instructions in it, so it only ever grows. Checking here, not
// on edit, also catches text added from Obsidian or through a shell. Under the
// limit the hook prints nothing, so it costs no context.
import { statSync } from "node:fs";
import { join } from "node:path";
import { resolveVault } from "./lib.mjs";

const LIMIT_BYTES = 4096;

try {
  const vault = resolveVault();
  if (!vault) process.exit(0);

  const { size } = statSync(join(vault, "CLAUDE.local.md"), { throwIfNoEntry: false }) ?? {
    size: 0,
  };
  if (size > LIMIT_BYTES) {
    const text =
      `CLAUDE.local.md is ${size} bytes, over its ${LIMIT_BYTES}-byte budget, and every ` +
      "session loads it. Tell the owner, and propose moving what not every session needs: " +
      "one project's rules to `.claude/rules/project-<slug>.md` with " +
      "`paths: projects/NNNN-<slug>/**`, a target repository's rules to its " +
      "`.claude/rules/`, background and history to the wiki. Move nothing without their approval.";
    process.stdout.write(
      JSON.stringify({
        hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: text },
      }),
    );
  }
} catch (err) {
  // Never fail a session over a size check.
  console.error(`[workhub] local instructions check skipped: ${err.message}`);
}
process.exit(0);
