// Runs the Claude Code hook scripts from OpenCode, so both harnesses share one
// implementation of every check and injection. A hook takes its payload as JSON
// on stdin and answers as JSON on stdout; the plugins translate OpenCode events
// into that payload and apply the answer their own way.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { enabledPluginDir } from "../../scripts/lib/claude-plugin-sync-core.mjs";
import { nodeExecutable } from "./project-context-core.ts";

const DEFAULT_TIMEOUT_MS = 15_000;

export interface HookOutput {
  systemMessage?: string;
  hookSpecificOutput?: {
    additionalContext?: string;
    permissionDecision?: "allow" | "ask" | "deny";
    permissionDecisionReason?: string;
  };
}

export interface HookRequest {
  /** Harness plugin that owns the script, e.g. "workhub". */
  plugin: string;
  /** Script path under the plugin, e.g. "hooks/task-brief.mjs". */
  script: string;
  workspaceRoot: string;
  payload?: Record<string, unknown>;
  timeoutMs?: number;
}

/**
 * The hook's answer, or null when the plugin is off or not installed, the
 * script had nothing to say, or it failed. Never throws: a broken hook must
 * not break the session.
 */
export function runHook(request: HookRequest): Promise<HookOutput | null> {
  const { plugin, script, workspaceRoot, payload = {}, timeoutMs = DEFAULT_TIMEOUT_MS } = request;
  const root = enabledPluginDir(plugin, workspaceRoot);
  if (!root) return Promise.resolve(null);
  const scriptPath = join(root, script);
  if (!existsSync(scriptPath)) return Promise.resolve(null);

  return new Promise((resolve) => {
    try {
      const child = spawn(nodeExecutable(), [scriptPath], {
        cwd: workspaceRoot,
        stdio: ["pipe", "pipe", "ignore"],
        windowsHide: true,
        timeout: timeoutMs,
        env: { ...process.env, CLAUDE_PLUGIN_ROOT: root, CLAUDE_PROJECT_DIR: workspaceRoot },
      });
      let out = "";
      child.stdout.on("data", (chunk: Buffer) => {
        out += chunk.toString("utf8");
      });
      // A hook may exit without reading stdin; that is not a failure.
      child.stdin.on("error", () => {});
      child.on("error", () => resolve(null));
      child.on("close", () => {
        try {
          resolve(JSON.parse(out) as HookOutput);
        } catch {
          resolve(null);
        }
      });
      child.stdin.end(JSON.stringify({ cwd: workspaceRoot, ...payload }));
    } catch {
      resolve(null);
    }
  });
}

/** Just the context a hook wants the model to read, or "". */
export async function hookContext(request: HookRequest): Promise<string> {
  return (await runHook(request))?.hookSpecificOutput?.additionalContext ?? "";
}
