// Re-injects the "reply in <language>" reminder into every model turn via the
// session `context` hook, so it cannot drift out of a long session. The text
// and the settings precedence are the workhub response-language.mjs hook's; it
// runs once per user prompt and the answer is reused for that prompt's turns.
//
// Each injection is appended to .opencode/plugins/logs/inject-response-language.log
// so users can confirm it happened.
import { Plugin } from "@opencode/plugin";
import { appendFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { hookContext } from "./lib/hook-bridge.ts";
import { normalizePath } from "./lib/project-context-core.ts";

export default Plugin.define({
  id: "inject-response-language",
  async setup(ctx) {
    const workspaceRoot = normalizePath(ctx.location.directory);
    const logDir = join(workspaceRoot, ".opencode", "plugins", "logs");
    const logPath = join(logDir, "inject-response-language.log");

    const reminderBySession = new Map<string, string>();
    const turnBySession = new Map<string, number>();

    const readReminder = async (sessionID: string): Promise<string> => {
      const reminder = await hookContext({
        plugin: "workhub",
        script: "hooks/response-language.mjs",
        workspaceRoot,
        payload: { session_id: sessionID },
      });
      reminderBySession.set(sessionID, reminder);
      return reminder;
    };

    await ctx.session.hook("prompt", async (event) => {
      await readReminder(event.sessionID);
    });

    await ctx.session.hook("context", async (event) => {
      const reminder =
        reminderBySession.get(event.sessionID) ?? (await readReminder(event.sessionID));
      if (!reminder) return;

      const turn = (turnBySession.get(event.sessionID) ?? 0) + 1;
      turnBySession.set(event.sessionID, turn);
      event.system.push({ type: "text", text: reminder });

      try {
        mkdirSync(logDir, { recursive: true });
        appendFileSync(logPath, `${new Date().toISOString()}\tsession=${event.sessionID}\tturn=${turn}\n`);
      } catch {
        // Logging is best-effort; never break the turn on a log failure.
      }
    });
  },
});
