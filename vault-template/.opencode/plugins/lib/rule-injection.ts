// Appends what a Claude Code rule hook answers to the result of the read / edit
// / write call that triggered it, so the guidance reaches the model in the same
// turn. The hook de-duplicates per session, so nothing is tracked here.
import type { Plugin } from "@opencode/plugin";
import { hookContext } from "./hook-bridge.ts";
import { appendTextToToolContent, fileToolCalls, normalizePath } from "./project-context-core.ts";

export async function injectRuleHook(
  ctx: Pick<Plugin.Context, "tool" | "location">,
  options: { script: string; source: string; intro: string },
): Promise<void> {
  const workspaceRoot = normalizePath(ctx.location.directory);

  await ctx.tool.hook("execute.after", async (event) => {
    if (event.status !== "completed") return;

    const blocks: string[] = [];
    for (const call of fileToolCalls(event.tool, event.input)) {
      const context = await hookContext({
        plugin: "workhub",
        script: options.script,
        workspaceRoot,
        payload: {
          session_id: event.sessionID,
          tool_name: call.tool,
          tool_input: { file_path: call.filePath },
        },
      });
      if (context) blocks.push(context);
    }
    if (blocks.length === 0) return;

    const suffix = [
      "",
      `<injected-project-guidance source="${options.source}">`,
      options.intro,
      "It is injected by the harness and is not part of the tool output.",
      blocks.join("\n\n"),
      "</injected-project-guidance>",
    ].join("\n");
    event.result = {
      ...event.result,
      content: appendTextToToolContent(event.result.content, suffix),
    };
  });
}
