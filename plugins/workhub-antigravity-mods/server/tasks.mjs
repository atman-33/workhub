import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const unquote = (v) => v.trim().replace(/^["']|["']$/g, "");

export function field(head, key) {
  const m = head.match(new RegExp(`^${key}:[ \\t]*(.*)$`, "m"));
  return m ? unquote(m[1]) : "";
}

export function listField(head, key) {
  const m = head.match(new RegExp(`^${key}:[ \\t]*(.*)$`, "m"));
  if (!m) return [];
  const inline = m[1].trim();
  if (inline.startsWith("[")) {
    return inline
      .replace(/^\[|\]$/g, "")
      .split(",")
      .map(unquote)
      .filter(Boolean);
  }
  if (inline) return [unquote(inline)];
  const out = [];
  const rest = head.slice((m.index ?? 0) + m[0].length).split("\n").slice(1);
  for (const line of rest) {
    const item = line.match(/^\s*-\s*(.+)$/);
    if (!item) break;
    out.push(unquote(item[1]));
  }
  return out;
}

export function orderOf(raw) {
  const n = raw.trim() === "" ? NaN : Number(raw);
  return Number.isFinite(n) ? n : undefined;
}

export function byOrder(a, b) {
  const ao = a.order ?? Number.POSITIVE_INFINITY;
  const bo = b.order ?? Number.POSITIVE_INFINITY;
  if (ao !== bo) return ao < bo ? -1 : 1;
  return a.id.localeCompare(b.id);
}

export function parseTask(text, file) {
  const m = text.replace(/\r/g, "").match(/^---\n([\s\S]*?)\n---/);
  if (!m) return undefined;
  const head = m[1];
  const id = field(head, "id");
  if (!id) return undefined;
  return {
    id,
    title: field(head, "title"),
    status: field(head, "status"),
    priority: field(head, "priority"),
    blocked: field(head, "blocked") === "true",
    blockedNote: field(head, "blocked_note"),
    blockedSince: field(head, "blocked_since"),
    order: orderOf(field(head, "order")),
    dependsOn: listField(head, "depends_on"),
    waitingOn: [],
    completed: field(head, "completed"),
    project: field(head, "project"),
    backlog: field(head, "backlog"),
    file: file.replace(/\\/g, "/"),
  };
}

export function isVaultDir(dir) {
  try {
    return (
      fs.statSync(path.join(dir, "tasks")).isDirectory() &&
      fs.statSync(path.join(dir, "_ai")).isDirectory()
    );
  } catch {
    return false;
  }
}

export function resolveVault(cwd = process.cwd()) {
  if (process.env.WORKHUB_VAULT && isVaultDir(process.env.WORKHUB_VAULT)) {
    return path.resolve(process.env.WORKHUB_VAULT).replace(/\\/g, "/");
  }
  let dir = path.resolve(cwd);
  for (let i = 0; i < 64 && dir; i++) {
    if (isVaultDir(dir)) return dir.replace(/\\/g, "/");
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  const candidates = [
    path.join(os.homedir(), ".workhub", "config.json"),
    process.env.APPDATA ? path.join(process.env.APPDATA, "workhub", "config.json") : "",
    path.join(os.homedir(), ".config", "workhub", "config.json"),
  ].filter(Boolean);

  for (const cfg of candidates) {
    try {
      const parsed = JSON.parse(fs.readFileSync(cfg, "utf8"));
      const vp = parsed?.vault_path || parsed?.settings?.vault_path;
      if (vp && isVaultDir(vp)) return path.resolve(vp).replace(/\\/g, "/");
    } catch {
      // ignore missing/invalid config
    }
  }
  return undefined;
}

const backlogCache = new Map();

export function findBacklogFile(vault, project, backlog) {
  if (!project || !backlog) return undefined;
  const key = `${vault}|${project}/${backlog}`;
  if (backlogCache.has(key)) return backlogCache.get(key);
  try {
    const projectsDir = path.join(vault, "projects");
    const projectEntry = fs
      .readdirSync(projectsDir, { withFileTypes: true })
      .find((d) => d.isDirectory() && d.name.endsWith(`-${project}`));
    if (!projectEntry) return undefined;
    const backlogDir = path.join(projectsDir, projectEntry.name, "backlog");
    const itemEntry = fs
      .readdirSync(backlogDir, { withFileTypes: true })
      .find((d) => d.isDirectory() && d.name.startsWith(`${backlog}-`));
    if (!itemEntry) return undefined;
    const notePath = path.join(backlogDir, itemEntry.name, `${itemEntry.name}.md`);
    if (!fs.existsSync(notePath)) return undefined;
    const normalized = notePath.replace(/\\/g, "/");
    backlogCache.set(key, normalized);
    return normalized;
  } catch {
    return undefined;
  }
}

export function loadTasks(vault) {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const today = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

  if (!vault) {
    return { tasks: [], today, error: "Workhub vault not found." };
  }

  try {
    const tasksDir = path.join(vault, "tasks");
    const entries = fs.readdirSync(tasksDir, { withFileTypes: true });
    const tasks = [];

    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.endsWith(".md")) continue;
      const fullPath = path.join(tasksDir, entry.name);
      try {
        const raw = fs.readFileSync(fullPath, "utf8");
        const task = parseTask(raw, fullPath);
        if (task) {
          task.backlogFile = findBacklogFile(vault, task.project, task.backlog);
          tasks.push(task);
        }
      } catch {
        // skip unreadable task file
      }
    }

    const byId = new Map(tasks.map((t) => [t.id, t]));
    for (const t of tasks) {
      t.waitingOn = t.dependsOn.filter((id) => {
        const dep = byId.get(id);
        return dep !== undefined && dep.status !== "review" && dep.status !== "done";
      });
    }

    tasks.sort(byOrder);
    return { tasks, today };
  } catch (err) {
    return { tasks: [], today, error: String(err) };
  }
}

export function findTaskCli() {
  const home = os.homedir();
  const cacheRoot = path.join(home, ".claude", "plugins", "cache", "workhub-marketplace", "workhub");
  try {
    const versions = fs
      .readdirSync(cacheRoot, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort((a, b) => {
        const x = a.split(".").map(Number);
        const y = b.split(".").map(Number);
        for (let i = 0; i < 3; i++) {
          if ((x[i] || 0) !== (y[i] || 0)) return (y[i] || 0) - (x[i] || 0);
        }
        return 0;
      });
    for (const v of versions) {
      const cli = path.join(cacheRoot, v, "scripts", "task-cli.mjs");
      if (fs.existsSync(cli)) return cli;
    }
  } catch {
    // ignore missing cache
  }

  const marketplaceCli = path.join(
    home,
    ".claude",
    "plugins",
    "marketplaces",
    "workhub-marketplace",
    "plugins",
    "workhub",
    "scripts",
    "task-cli.mjs",
  );
  if (fs.existsSync(marketplaceCli)) return marketplaceCli;
  return undefined;
}
