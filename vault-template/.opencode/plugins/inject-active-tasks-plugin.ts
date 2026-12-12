import { Plugin } from "@opencode/plugin";
import { hookContext } from "./lib/hook-bridge.ts";
import { isChildSession, normalizePath } from "./lib/project-context-core.ts";

// The live-task brief (workhub task-brief.mjs), once per main session. OpenCode
// has no SessionStart, so it rides the first prompt.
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

      const brief = await hookContext({
        plugin: "workhub",
        script: "hooks/task-brief.mjs",
        workspaceRoot,
        payload: { session_id: event.sessionID, source: "startup" },
      });
      if (brief) event.prompt.text = `${brief}\n\n${event.prompt.text}`;
    });
  },
});
