import { Plugin } from "@opencode/plugin";
import { runHook, type HookRequest } from "./lib/hook-bridge.ts";
import { fileToolCalls, normalizePath } from "./lib/project-context-core.ts";

// Permission action of our own, so the prompt is raised by the guards alone and
// no allow rule written for another action answers it.
const GUARD_ACTION = "workhub-guard";
const SHELL_TOOLS = new Set(["shell", "bash"]);

type Check = Pick<HookRequest, "script" | "payload"> & { resource: string };

// The PreToolUse guards of the workhub plugin: overwriting a hand-written vault
// note (vault-write-guard.mjs) and creating a worktree a task did not ask for
// (worktree-guard.mjs, which also reads the app's on/off setting).
export default Plugin.define({
  id: "workhub-guard",
  async setup(ctx) {
    const workspaceRoot = normalizePath(ctx.location.directory);

    // Permissions default to allow; a guard's question has to be asked.
    await ctx.permission.hook("evaluate", (event) => {
      if (event.action === GUARD_ACTION) event.effect = "ask";
    });

    await ctx.tool.hook("execute.before", async (event) => {
      for (const check of checksFor(event.tool, event.input)) {
        const answer = await runHook({
          plugin: "workhub",
          script: check.script,
          workspaceRoot,
          payload: { session_id: event.sessionID, ...check.payload },
        });
        const decision = answer?.hookSpecificOutput?.permissionDecision;
        const reason = answer?.hookSpecificOutput?.permissionDecisionReason ?? "workhub guard";
        if (decision === "deny") throw new Error(reason);
        if (decision !== "ask") continue;
        await ctx.permission.assert({
          sessionID: event.sessionID,
          agent: event.agent,
          action: GUARD_ACTION,
          resources: [check.resource],
          metadata: { reason },
        });
      }
    });
  },
});

function checksFor(tool: string, input: unknown): Check[] {
  if (SHELL_TOOLS.has(tool.toLowerCase())) {
    const command = (input as { command?: unknown } | null)?.command;
    if (typeof command !== "string") return [];
    return [
      {
        script: "hooks/worktree-guard.mjs",
        payload: { tool_name: "Bash", tool_input: { command } },
        resource: command,
      },
    ];
  }
  return fileToolCalls(tool, input)
    .filter((call) => call.tool === "Write")
    .map((call) => ({
      script: "hooks/vault-write-guard.mjs",
      payload: { tool_name: call.tool, tool_input: { file_path: call.filePath } },
      resource: call.filePath,
    }));
}
