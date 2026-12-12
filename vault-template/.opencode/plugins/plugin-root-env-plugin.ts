// Supplies CLAUDE_PLUGIN_ROOT to every shell command OpenCode runs, pointing at
// the workhub plugin's source tree.
//
// Why: the workhub skills call `node "${CLAUDE_PLUGIN_ROOT}/scripts/task-cli.mjs`.
// Claude Code sets that variable; OpenCode does not, so point it at the plugin
// where Claude Code installed it.
//
// Scope: workhub only, the one harness plugin whose skills ship scripts they
// run. A variable already set (an override, or a Claude Code child process)
// wins, and a missing tree sets nothing, so a machine without the plugin
// behaves exactly as before.
import { Plugin } from "@opencode/plugin";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { enabledPluginDir } from "../scripts/lib/claude-plugin-sync-core.mjs";
import { normalizePath } from "./lib/project-context-core.ts";

export default Plugin.define({
  id: "plugin-root-env",
  async setup(ctx) {
    await ctx.shell.hook("create.before", (event) => {
      if (event.env.CLAUDE_PLUGIN_ROOT || process.env.CLAUDE_PLUGIN_ROOT) {
        return;
      }
      const root = enabledPluginDir("workhub", normalizePath(ctx.location.directory));
      if (root && existsSync(join(root, "scripts", "task-cli.mjs"))) {
        event.env.CLAUDE_PLUGIN_ROOT = root;
      }
    });
  },
});
