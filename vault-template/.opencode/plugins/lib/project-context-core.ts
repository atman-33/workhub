// Shared helpers for the OpenCode plugins: what differs from Claude Code
// (session identity, tool shapes, the runtime binary). The checks and
// injections themselves live in the Claude Code hooks; see hook-bridge.ts.
import type { Plugin } from "@opencode/plugin";
import { readFileSync } from "node:fs";

export interface FileToolCall {
  tool: "Read" | "Edit" | "Write";
  filePath: string;
}

/** The files a read / edit / write call touched, named as Claude Code names the tool. */
export function fileToolCalls(toolName: string, input: unknown): FileToolCall[] {
  const tool = { read: "Read", edit: "Edit", write: "Write" }[toolName.toLowerCase()] as
    | FileToolCall["tool"]
    | undefined;
  return tool ? collectTouchedPaths(input).map((filePath) => ({ tool, filePath })) : [];
}

export function normalizePath(value: string): string {
  return String(value).replace(/\\/g, "/").replace(/\/+$/, "");
}

export function safeReadText(filePath: string): string | null {
  try {
    return readFileSync(filePath, "utf8");
  } catch {
    return null;
  }
}

/**
 * The Node binary to run a `.mjs` helper with.
 *
 * Not simply `process.execPath`: that is Node only when a plugin runs under
 * Desktop's sidecar. The opencode CLI is a Bun single-file binary, so there it
 * is `opencode(.exe)` itself, and spawning it with a script path prints the
 * CLI's usage and exits 1 — which is why OpenCode never once captured a memory
 * (T-0371). Fall back to `node` on PATH, which every workhub helper needs anyway.
 */
export function nodeExecutable(): string {
  const exec = process.execPath ?? "";
  const base = exec.split(/[\\/]/).pop() ?? "";
  return /^node(\.exe)?$/i.test(base) ? exec : "node";
}

export function collectTouchedPaths(args: unknown): string[] {
  const candidates: string[] = [];
  pushCandidatePaths(args, candidates);
  return [...new Set(candidates.map(normalizePath).filter(Boolean))];
}

function pushCandidatePaths(value: unknown, output: string[]): void {
  if (!value) {
    return;
  }

  if (typeof value === "string") {
    output.push(value);
    return;
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      pushCandidatePaths(item, output);
    }
    return;
  }

  if (typeof value !== "object") {
    return;
  }

  const record = value as Record<string, unknown>;
  pushCandidatePaths(record.file_path, output);
  pushCandidatePaths(record.path, output);
  pushCandidatePaths(record.file_paths, output);
  pushCandidatePaths(record.files, output);
}

// Blocks this harness injects into the user prompt via V2 `prompt` hooks.
// Memory capture strips them back out so the engine never learns from its own
// (or another plugin's) injected context. Tool-result guidance
// (`injected-project-guidance`, `extended-rules`, ...) never reaches session
// messages, so it needs no stripping here.
const INJECTED_BLOCK_TAGS = [
  "project-context",
  "owner-identity",
  "secretary-agent",
  "workhub-memory",
  "claude-plugin-sync-drift",
  "active-tasks",
];

export function stripInjectedBlocks(text: string): string {
  let output = text;
  for (const tag of INJECTED_BLOCK_TAGS) {
    output = output.replace(
      new RegExp(`<${tag}>[\\s\\S]*?<\\/${tag}>`, "g"),
      "",
    );
  }
  return output.replace(/\n{3,}/g, "\n\n").trim();
}

type ToolTextContent = { type: "text"; text: string };

// Append harness guidance to a V2 tool result's content, preserving whatever
// shape the tool returned (plain string, structured content parts, or none).
export function appendTextToToolContent<C>(
  content: string | readonly C[] | undefined,
  suffix: string,
): string | (C | ToolTextContent)[] {
  if (typeof content === "string") {
    return content + suffix;
  }
  if (Array.isArray(content)) {
    return [...content, { type: "text", text: suffix }];
  }
  return suffix;
}

export interface SessionIdentity {
  parentID?: string;
  agent?: string;
}

type PluginSession = Pick<Plugin.Context, "session">;

// Session identity for sub-agent filtering. Unwraps defensively: the client
// returns the info object directly, but a wrapped `{ data }` shape is
// tolerated so a client/host skew fails open (treated as main session).
export async function readSessionIdentity(
  ctx: PluginSession,
  sessionID: string,
): Promise<SessionIdentity> {
  try {
    const raw = (await ctx.session.get({ sessionID })) as unknown;
    const info = (
      typeof raw === "object" &&
      raw !== null &&
      "data" in raw &&
      typeof (raw as { data?: unknown }).data === "object"
        ? (raw as { data: SessionIdentity }).data
        : raw
    ) as SessionIdentity;
    return {
      parentID:
        typeof info?.parentID === "string" && info.parentID
          ? info.parentID
          : undefined,
      agent: typeof info?.agent === "string" ? info.agent : undefined,
    };
  } catch {
    return {};
  }
}

export async function isChildSession(
  ctx: PluginSession,
  sessionID: string,
  cache: Map<string, boolean>,
): Promise<boolean> {
  const known = cache.get(sessionID);
  if (known !== undefined) {
    return known;
  }
  const { parentID } = await readSessionIdentity(ctx, sessionID);
  const child = parentID !== undefined;
  cache.set(sessionID, child);
  return child;
}

// Session transcript for memory capture. Same defensive unwrap as above.
export async function readSessionMessages(
  ctx: PluginSession,
  sessionID: string,
): Promise<unknown[]> {
  try {
    const raw = (await ctx.session.context({ sessionID })) as unknown;
    if (Array.isArray(raw)) {
      return raw;
    }
    const data =
      typeof raw === "object" && raw !== null && "data" in raw
        ? (raw as { data?: unknown }).data
        : undefined;
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}
