import { Plugin } from "@opencode/plugin";
import { runHook } from "./lib/hook-bridge.ts";
import { fileToolCalls, normalizePath } from "./lib/project-context-core.ts";

// Longer than the hook's own per-command timeout.
const FORMAT_HOOK_TIMEOUT_MS = 130_000;

// Format commands of the registered project a file was written in
// (engineering post-format-project.mjs).
export default Plugin.define({
  id: "post-format-project",
  async setup(ctx) {
    const workspaceRoot = normalizePath(ctx.location.directory);

    await ctx.tool.hook("execute.after", async (event) => {
      if (event.status !== "completed") return;

      for (const call of fileToolCalls(event.tool, event.input)) {
        if (call.tool === "Read") continue;
        await runHook({
          plugin: "engineering",
          script: "hooks/scripts/post-format-project.mjs",
          workspaceRoot,
          payload: {
            session_id: event.sessionID,
            tool_name: call.tool,
            tool_input: { file_path: call.filePath },
          },
          timeoutMs: FORMAT_HOOK_TIMEOUT_MS,
        });
      }
    });
  },
});
