import { Plugin } from "@opencode/plugin";
import { appendFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import {
  syncUserPlugins,
  syncVaultAgents,
  type SyncReport,
} from "../scripts/lib/claude-plugin-sync-core.mjs";
import { normalizePath } from "./lib/project-context-core.ts";

// Commands, agents and custom tools are the artifacts OpenCode only loads from
// its own folders, so they are copied at startup: updated while untouched,
// removed when their plugin is disabled, and left alone once edited by hand.
export default Plugin.define({
  id: "claude-plugin-sync",
  async setup(ctx) {
    const workspaceRoot = normalizePath(ctx.location.directory);

    for (const sync of [
      () => syncUserPlugins({ cwd: workspaceRoot }),
      () => syncVaultAgents(workspaceRoot),
    ]) {
      try {
        log(workspaceRoot, sync());
      } catch (err) {
        console.error(`[workhub] plugin sync skipped: ${(err as Error).message}`);
      }
    }
  },
});

function log(workspaceRoot: string, report: SyncReport): void {
  if (report.copied.length === 0 && report.removed.length === 0) return;
  const dir = join(workspaceRoot, ".opencode", "plugins", "logs");
  mkdirSync(dir, { recursive: true });
  appendFileSync(
    join(dir, "claude-plugin-sync.log"),
    `${new Date().toISOString()} ${JSON.stringify(report)}\n`,
  );
}
