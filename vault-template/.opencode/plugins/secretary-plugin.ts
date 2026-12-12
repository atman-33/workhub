// OpenCode adapter for the workhub secretary agent. The pieces map like this:
//
//   identity-inject.mjs     -> run as is, once per session (hook-bridge)
//   secretary-consulted.mjs -> `tool.execute.after` on the task tool
//   secretary-gate.mjs      -> the `ask_owner` tool below
//
// The gate is the one part that cannot be run as is. Claude has an
// AskUserQuestion tool to intercept; OpenCode has none, so instead of catching
// a question on its way out we *provide* the sanctioned way to ask and put the
// check inside it. It cannot stop a model that simply asks in prose; the
// injected rule is what covers that case, on both harnesses.
//
// The `ask_owner` tool requires the workhub app setting `secretary_enabled` to
// be explicitly true (~/.workhub/config.json) — off by default, since
// consulting a subagent costs tokens. Everything no-ops when the workhub plugin
// is disabled or the vault has no decision policy to judge from.
import { Plugin } from "@opencode/plugin";
import {
  isChildSession,
  nodeExecutable,
  normalizePath,
  readSessionIdentity,
} from "./lib/project-context-core.ts";
import { enabledPluginDir } from "../scripts/lib/claude-plugin-sync-core.mjs";
import { hookContext } from "./lib/hook-bridge.ts";
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const COMMS_CLI_TIMEOUT_MS = 15_000;

const OPENCODE_SECRETARY_NOTE = [
  "In OpenCode: consult the secretary with the `task` tool (agent \"secretary\"),",
  "and file what it escalates with the `ask_owner` tool instead of comms-cli.",
].join("\n");

// Same file format and directory as plugins/workhub/hooks/secretary-state.mjs,
// so a session that consulted the secretary under one harness is recognized by
// the other.
const STATE_DIR = join(homedir(), ".workhub", "secretary");

type SecretaryState = { consulted: boolean; blocks: number };

function readState(sessionID: string): SecretaryState {
  try {
    return JSON.parse(readFileSync(statePath(sessionID), "utf8")) as SecretaryState;
  } catch {
    return { consulted: false, blocks: 0 };
  }
}

function writeState(sessionID: string, state: SecretaryState): void {
  try {
    mkdirSync(STATE_DIR, { recursive: true });
    writeFileSync(statePath(sessionID), JSON.stringify(state));
  } catch {
    // State is an optimization, not a guarantee.
  }
}

function statePath(sessionID: string): string {
  return join(STATE_DIR, `${(sessionID || "default").replace(/[^A-Za-z0-9._-]/g, "_")}.json`);
}

function readAppConfig(): Record<string, any> {
  for (const dir of [
    join(homedir(), ".workhub"),
    process.env.APPDATA ? join(process.env.APPDATA, "workhub") : null,
  ]) {
    if (!dir) continue;
    try {
      return JSON.parse(readFileSync(join(dir, "config.json"), "utf8"));
    } catch {
      // try the next location
    }
  }
  return {};
}

function resolveVault(workspaceRoot: string): string | null {
  if (process.env.WORKHUB_VAULT) return process.env.WORKHUB_VAULT;
  if (existsSync(join(workspaceRoot, "tasks")) && existsSync(join(workspaceRoot, "_ai"))) {
    return workspaceRoot;
  }
  const cfg = readAppConfig();
  return cfg.settings?.vault_path ?? cfg.vault_path ?? null;
}

/**
 * `comms-cli.mjs` of the workhub Claude plugin. Questions are filed by that CLI
 * on both harnesses so id allocation and the file format have exactly one
 * implementation.
 */
function resolveCommsCli(workspaceRoot: string): string | null {
  const root = enabledPluginDir("workhub", workspaceRoot);
  const cli = root ? join(root, "scripts", "comms-cli.mjs") : null;
  return cli && existsSync(cli) ? cli : null;
}

function runCommsCli(cli: string, args: string[], vault: string): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(
      nodeExecutable(),
      [cli, ...args, "--vault", vault],
      { timeout: COMMS_CLI_TIMEOUT_MS },
      (error, stdout, stderr) => {
        if (error) reject(new Error(stderr.trim() || error.message));
        else resolve(stdout.trim());
      },
    );
  });
}

interface AskOwnerInput {
  question: string;
  context?: string;
  options?: string[];
  task?: string;
}

export default Plugin.define({
  id: "secretary",
  async setup(ctx) {
    const workspaceRoot = normalizePath(ctx.location.directory);
    if (!enabledPluginDir("workhub", workspaceRoot)) return;
    const vault = resolveVault(workspaceRoot);
    // Same layout as plugins/workhub/hooks/lib.mjs (resolveIdentityDir and
    // friends). No fallback to the pre-migration `profile/`: the vault-upgrade
    // skill moves it, and a fallback would hide a vault that was never migrated.
    if (!vault || !existsSync(join(vault, "memory", "identity", "decision-policy.md"))) return;
    const secretaryOn = readAppConfig().settings?.secretary_enabled === true;

    const injected = new Set<string>();
    const childCache = new Map<string, boolean>();

    if (secretaryOn) {
      await ctx.tool.transform((editor) => {
        editor.add({
          name: "ask_owner",
          description:
            "File a question for the owner (workhub). Use this instead of asking the " +
            "owner directly. Requires consulting the `secretary` subagent first — it " +
            "decides most questions itself, and this tool is only for what it escalates.",
          input: {
            type: "object",
            properties: {
              question: {
                type: "string",
                description: "The single question, self-contained.",
              },
              context: {
                type: "string",
                description:
                  "Background the owner needs in order to answer, 2-4 lines.",
              },
              options: {
                type: "array",
                items: { type: "string" },
                description:
                  'Options to choose from, e.g. "A: keep the current name".',
              },
              task: {
                type: "string",
                description: "Related task id, e.g. T-0042.",
              },
            },
            required: ["question"],
            additionalProperties: false,
          },
          execute: async (rawInput, context) => {
            const args = rawInput as AskOwnerInput;
            const state = readState(context.sessionID);
            if (!state.consulted) {
              return {
                content:
                  "Not filed. Consult the `secretary` subagent first (task tool, agent " +
                  '"secretary"), passing this question, its options and the task context. ' +
                  "If it answers DECIDE, act on that and record it as a `[decision]` history " +
                  "line (`decided_by: secretary`) on the wiki page instead of asking. Call " +
                  "ask_owner again only for what it escalates.",
              };
            }

            const cli = resolveCommsCli(workspaceRoot);
            if (!cli) {
              return {
                content:
                  "Could not find comms-cli.mjs — the workhub Claude plugin does not look " +
                  "installed. Write the question into the vault's `_ai/comms/` by hand, " +
                  "following the format of the files already there.",
              };
            }

            const cliArgs = ["ask", "--question", args.question];
            if (args.context) cliArgs.push("--context", args.context);
            if (args.task) cliArgs.push("--task", args.task);
            for (const option of args.options ?? []) cliArgs.push("--option", option);

            try {
              const output = await runCommsCli(cli, cliArgs, vault);
              // Re-arm the gate so the next question is checked again.
              writeState(context.sessionID, { ...state, consulted: false });
              return {
                content:
                  `${output}\n\nMark the task blocked (\`blocked: true\` with a ` +
                  "`blocked_note` naming the question) and continue with whatever does not " +
                  "depend on the answer.",
              };
            } catch (error) {
              return {
                content: `Failed to file the question: ${
                  error instanceof Error ? error.message : String(error)
                }`,
              };
            }
          },
        });
      });
    }

    await ctx.session.hook("prompt", async (event) => {
      if (injected.has(event.sessionID)) return;
      // The secretary's own session does not need to be told to consult itself,
      // and neither does any other sub-agent session.
      if (await isChildSession(ctx, event.sessionID, childCache)) return;
      const identity = await readSessionIdentity(ctx, event.sessionID);
      if (identity.agent === "secretary") return;
      injected.add(event.sessionID);

      // The rules are the Claude Code hook's; only how to carry them out differs.
      const rules = await hookContext({
        plugin: "workhub",
        script: "hooks/identity-inject.mjs",
        workspaceRoot,
        payload: { session_id: event.sessionID },
      });
      if (!rules) return;
      const note = secretaryOn ? `\n\n${OPENCODE_SECRETARY_NOTE}` : "";

      event.prompt.text = `${rules}${note}\n\n${event.prompt.text}`;
    });

    await ctx.tool.hook("execute.after", (event) => {
      if (!secretaryOn) return;
      if (event.status !== "completed") return;
      if (event.tool !== "task") return;
      const input = event.input as { subagent_type?: string; agent?: string };
      const agent = String(input?.agent ?? "");
      const subagent = String(input?.subagent_type ?? "");
      if (!`${agent} ${subagent}`.toLowerCase().includes("secretary")) return;
      writeState(event.sessionID, { ...readState(event.sessionID), consulted: true });
    });
  },
});
