import { Plugin } from "@opencode/plugin";
import { hookContext } from "./lib/hook-bridge.ts";
import { normalizePath } from "./lib/project-context-core.ts";

// The registered-project list (workhub inject-project-context.mjs), once per
// session on its first prompt.
export default Plugin.define({
  id: "inject-project-context",
  async setup(ctx) {
    const workspaceRoot = normalizePath(ctx.location.directory);
    const injected = new Set<string>();

    await ctx.session.hook("prompt", async (event) => {
      if (injected.has(event.sessionID)) return;
      injected.add(event.sessionID);

      const context = await hookContext({
        plugin: "workhub",
        script: "hooks/harness/inject-project-context.mjs",
        workspaceRoot,
        payload: { session_id: event.sessionID },
      });
      if (context) event.prompt.text = `${context}\n\n${event.prompt.text}`;
    });
  },
});
