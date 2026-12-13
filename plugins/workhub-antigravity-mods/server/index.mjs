import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { findTaskCli, loadTasks, resolveVault } from "./tasks.mjs";
import { getSessionStatus } from "./session-status.mjs";

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PLUGIN_ROOT = path.resolve(__dirname, "..");

const APP_URI = "ui://workhub/tasks.html";
const APP_MIME = "text/html;profile=mcp-app";

function parseDataDir() {
  for (const arg of process.argv.slice(2)) {
    if (arg.startsWith("--data-dir=")) {
      return arg.slice("--data-dir=".length);
    }
  }
  return path.join(PLUGIN_ROOT, ".data");
}

const DATA_DIR = parseDataDir();
const PREFS_FILE = path.join(DATA_DIR, "prefs.json");

function readPrefs() {
  try {
    const raw = fs.readFileSync(PREFS_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return {
      projectFilter: typeof parsed.projectFilter === "string" ? parsed.projectFilter : "__all__",
      showInbox: Boolean(parsed.showInbox),
    };
  } catch {
    return { projectFilter: "__all__", showInbox: false };
  }
}

function writePrefs(next) {
  const current = readPrefs();
  const merged = {
    projectFilter:
      typeof next.projectFilter === "string" ? next.projectFilter : current.projectFilter,
    showInbox: typeof next.showInbox === "boolean" ? next.showInbox : current.showInbox,
  };
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(PREFS_FILE, JSON.stringify(merged, null, 2), "utf8");
  return merged;
}

function readAppHtml() {
  const override = process.env.WORKHUB_AG_APP_HTML;
  const htmlPath = override || path.join(PLUGIN_ROOT, "ui", "dist", "app.html");
  if (!fs.existsSync(htmlPath)) {
    return `<!doctype html><html><body style="font-family:sans-serif;padding:16px">
      <h3>UI bundle not found</h3>
      <p>Run <code>npm install && npm run build</code> in <code>${PLUGIN_ROOT}</code>.</p>
    </body></html>`;
  }
  return fs.readFileSync(htmlPath, "utf8");
}

async function openInObsidian(filePath) {
  const windows = process.platform === "win32" || /^[A-Za-z]:/.test(filePath);
  const p = windows ? filePath.replace(/\//g, "\\") : filePath;
  const uri = `obsidian://open?path=${encodeURIComponent(p).replace(/'/g, "%27")}`;

  if (windows) {
    await execFileAsync("rundll32.exe", ["url.dll,FileProtocolHandler", uri]);
  } else if (process.platform === "darwin") {
    await execFileAsync("open", [uri]);
  } else {
    await execFileAsync("xdg-open", [uri]);
  }
}

async function buildPayload(extra = {}) {
  const vault = resolveVault();
  const { tasks, today, error } = loadTasks(vault);
  const prefs = readPrefs();
  const sessionStatus = await getSessionStatus(vault);
  const projects = Array.from(new Set(tasks.map((t) => t.project).filter(Boolean))).sort((a, b) =>
    a.localeCompare(b),
  );
  return {
    vault: vault ?? "",
    today,
    tasks,
    projects,
    prefs,
    sessionStatus,
    error,
    ...extra,
  };
}

function summarizeTasks(payload) {
  if (payload.error) return `Workhub Tasks error: ${payload.error}`;
  const counts = { doing: 0, review: 0, todo: 0, inbox: 0, doneToday: 0 };
  for (const t of payload.tasks) {
    if (t.status === "doing") counts.doing++;
    else if (t.status === "review") counts.review++;
    else if (t.status === "todo") counts.todo++;
    else if (t.status === "inbox") counts.inbox++;
    else if (t.status === "done" && t.completed.startsWith(payload.today)) counts.doneToday++;
  }
  return (
    `Workhub Tasks (${payload.vault}): ` +
    `Doing ${counts.doing}, Review ${counts.review}, ToDo ${counts.todo}, ` +
    `Done today ${counts.doneToday}, Inbox ${counts.inbox}.`
  );
}

const ACTION_ARGS = {
  doing: (id) => ["update", id, "--status", "doing"],
  todo: (id) => ["update", id, "--status", "todo"],
  inbox: (id) => ["update", id, "--status", "inbox"],
  review: (id) => ["update", id, "--status", "review"],
  done: (id) => ["update", id, "--status", "done"],
  archive: (id) => ["archive", id],
  block: (id, note) =>
    note
      ? ["update", id, "--blocked", "true", "--blocked-note", note]
      : ["update", id, "--blocked", "true"],
  unblock: (id) => ["update", id, "--blocked", "false"],
};

const server = new Server(
  { name: "workhub-antigravity-mods", version: "0.1.0" },
  { capabilities: { tools: {}, resources: {} } },
);

server.setRequestHandler(ListResourcesRequestSchema, async () => ({
  resources: [
    {
      uri: APP_URI,
      name: "Workhub Tasks UI",
      mimeType: APP_MIME,
      _meta: { ui: { prefersBorder: false } },
    },
  ],
}));

server.setRequestHandler(ReadResourceRequestSchema, async (req) => {
  if (req.params.uri !== APP_URI) {
    throw new Error(`Unknown resource: ${req.params.uri}`);
  }
  return {
    contents: [
      {
        uri: APP_URI,
        mimeType: APP_MIME,
        text: readAppHtml(),
        _meta: { ui: { prefersBorder: false } },
      },
    ],
  };
});

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: "open_workhub_tasks",
      title: "Workhub Tasks",
      description:
        "Open the interactive Workhub task board in the side pane or sidebar to view tasks by status, filter by project, and update statuses.",
      inputSchema: {
        type: "object",
        properties: {
          project: {
            type: "string",
            description: "Optional project slug to pre-filter tasks.",
          },
          query: {
            type: "string",
            description: "Optional search query to pre-filter tasks.",
          },
        },
      },
      _meta: {
        ui: { resourceUri: APP_URI },
        "com.google.antigravity/ui": {
          entrypoints: [
            { type: "aux_pane", title: "Tasks", hideFloatingComposer: true },
            { type: "global", title: "Workhub Tasks" },
          ],
        },
      },
    },
    {
      name: "app_get_tasks",
      title: "Get Workhub tasks (app-only)",
      description: "Internal tool for the Workhub Tasks UI to refresh task data.",
      inputSchema: { type: "object", properties: {} },
      _meta: { ui: { visibility: ["app"] } },
    },
    {
      name: "app_update_task",
      title: "Update Workhub task (app-only)",
      description: "Internal tool for the Workhub Tasks UI to update a task status or block state.",
      inputSchema: {
        type: "object",
        properties: {
          id: { type: "string" },
          action: { type: "string", enum: Object.keys(ACTION_ARGS) },
          blockedNote: { type: "string" },
        },
        required: ["id", "action"],
      },
      _meta: { ui: { visibility: ["app"] } },
    },
    {
      name: "app_save_prefs",
      title: "Save Workhub UI prefs (app-only)",
      description: "Internal tool for the Workhub Tasks UI to persist filter preferences.",
      inputSchema: {
        type: "object",
        properties: {
          projectFilter: { type: "string" },
          showInbox: { type: "boolean" },
        },
      },
      _meta: { ui: { visibility: ["app"] } },
    },
    {
      name: "app_open_obsidian",
      title: "Open note in Obsidian (app-only)",
      description: "Internal tool for the Workhub Tasks UI to open a Markdown file in Obsidian.",
      inputSchema: {
        type: "object",
        properties: {
          path: { type: "string" },
        },
        required: ["path"],
      },
      _meta: { ui: { visibility: ["app"] } },
    },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (req) => {
  const { name, arguments: args = {} } = req.params;

  if (name === "open_workhub_tasks") {
    const payload = await buildPayload({
      initialProject: typeof args.project === "string" ? args.project : undefined,
      initialQuery: typeof args.query === "string" ? args.query : undefined,
    });
    return {
      content: [{ type: "text", text: summarizeTasks(payload) }],
      structuredContent: payload,
    };
  }

  if (name === "app_get_tasks") {
    const payload = await buildPayload();
    return {
      content: [{ type: "text", text: summarizeTasks(payload) }],
      structuredContent: payload,
    };
  }

  if (name === "app_save_prefs") {
    const prefs = writePrefs(args);
    return {
      content: [{ type: "text", text: "Preferences saved." }],
      structuredContent: { prefs },
    };
  }

  if (name === "app_open_obsidian") {
    const target = typeof args.path === "string" ? args.path : "";
    if (!target) {
      return { isError: true, content: [{ type: "text", text: "Missing path." }] };
    }
    try {
      await openInObsidian(target);
      return { content: [{ type: "text", text: `Opened ${target}` }] };
    } catch (err) {
      return { isError: true, content: [{ type: "text", text: String(err) }] };
    }
  }

  if (name === "app_update_task") {
    const id = typeof args.id === "string" ? args.id : "";
    const action = typeof args.action === "string" ? args.action : "";
    const blockedNote = typeof args.blockedNote === "string" ? args.blockedNote : "";
    const buildArgs = ACTION_ARGS[action];
    if (!id || !buildArgs) {
      return { isError: true, content: [{ type: "text", text: "Invalid task id or action." }] };
    }
    const cli = findTaskCli();
    if (!cli) {
      return {
        isError: true,
        content: [{ type: "text", text: "workhub task-cli.mjs not found." }],
      };
    }
    const vault = resolveVault();
    if (!vault) {
      return {
        isError: true,
        content: [{ type: "text", text: "Workhub vault not found." }],
      };
    }
    try {
      await execFileAsync(process.execPath, [cli, ...buildArgs(id, blockedNote), "--vault", vault]);
      const payload = await buildPayload();
      return {
        content: [{ type: "text", text: `Updated ${id} (${action}).` }],
        structuredContent: payload,
      };
    } catch (err) {
      const msg = err?.stderr || err?.stdout || String(err);
      return { isError: true, content: [{ type: "text", text: String(msg).trim() }] };
    }
  }

  return { isError: true, content: [{ type: "text", text: `Unknown tool: ${name}` }] };
});

const transport = new StdioServerTransport();
await server.connect(transport);
