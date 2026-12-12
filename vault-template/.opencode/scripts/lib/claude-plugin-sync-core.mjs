// Shared core for the OpenCode side of the workhub harness.
//
// The Claude Code plugins are the single source: OpenCode runs their hooks and
// reads their skills where they are installed. This module answers which
// plugins are on, where they live, and copies the few artifacts OpenCode can
// only load from its own folders (commands, agents, custom tools).
//
// Free of opencode imports so tests and plugins share it.
import crypto from "node:crypto";
import {
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";

export const MANIFEST_VERSION = 1;
export const MANIFEST_FILENAME = ".claude-plugin-sync-manifest.json";

/**
 * The plugins OpenCode carries: the harness set (required + recommended in
 * `.claude-plugin/catalog.json`), each only while enabled in Claude Code.
 */
export const HARNESS_PLUGINS = ["workhub", "engineering", "obsidian", "persona"];
const MARKETPLACE = "workhub-marketplace";

// ---------------------------------------------------------------------------
// Paths and enablement
// ---------------------------------------------------------------------------

export function defaultClaudePluginsRoot() {
  return process.env.CLAUDE_PLUGINS_ROOT || path.join(os.homedir(), ".claude", "plugins", "marketplaces");
}

export function defaultOpenCodeGlobalRoot() {
  return process.env.OPENCODE_GLOBAL_ROOT || path.join(os.homedir(), ".config", "opencode");
}

/** `WORKHUB_PLUGIN_ROOT`, `PERSONA_PLUGIN_ROOT`, ... override the location. */
export function pluginDir(name, marketplacesRoot) {
  const override = process.env[`${name.toUpperCase()}_PLUGIN_ROOT`];
  if (override) return override;
  return path.join(marketplacesRoot || defaultClaudePluginsRoot(), MARKETPLACE, "plugins", name);
}

export function userClaudeSettingsPath() {
  return process.env.CLAUDE_USER_SETTINGS || path.join(os.homedir(), ".claude", "settings.json");
}

/**
 * The `<name>@<marketplace>` refs enabled for a workspace, merged the way
 * Claude Code does: user settings, then the project's, then its local ones —
 * a later file wins for each plugin it mentions. Missing files are skipped.
 */
export function readEnabledPluginRefs(cwd) {
  const files = [userClaudeSettingsPath()];
  if (cwd) {
    files.push(path.join(cwd, ".claude", "settings.json"));
    files.push(path.join(cwd, ".claude", "settings.local.json"));
  }
  const merged = {};
  for (const file of files) {
    try {
      Object.assign(merged, JSON.parse(readFileSync(file, "utf8"))?.enabledPlugins);
    } catch {
      // missing or unreadable settings contribute nothing
    }
  }
  return new Set(Object.keys(merged).filter((ref) => merged[ref] === true));
}

export function isPluginEnabled(name, cwd) {
  return readEnabledPluginRefs(cwd).has(`${name}@${MARKETPLACE}`);
}

/** Source tree of an enabled plugin, or null when it is off or not installed. */
export function enabledPluginDir(name, cwd, marketplacesRoot) {
  if (!isPluginEnabled(name, cwd)) return null;
  const dir = pluginDir(name, marketplacesRoot);
  return existsSync(dir) ? dir : null;
}

// ---------------------------------------------------------------------------
// Skills
// ---------------------------------------------------------------------------

/** `key: value` frontmatter, including quoted and `>` / `|` block scalars. */
export function parseFrontmatter(text) {
  const match = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
  if (!match) return { meta: {}, body: text };
  const meta = {};
  const lines = match[1].split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const kv = /^([A-Za-z_][\w-]*):\s*(.*)$/.exec(lines[i]);
    if (!kv) continue;
    let value = kv[2].trim();
    if (/^[>|][+-]?$/.test(value)) {
      const folded = value.startsWith(">");
      const block = [];
      while (i + 1 < lines.length && (/^\s/.test(lines[i + 1]) || lines[i + 1] === "")) {
        block.push(lines[++i].trim());
      }
      value = block.join(folded ? " " : "\n").trim();
    } else {
      value = value.replace(/^(["'])([\s\S]*)\1$/, "$2");
    }
    meta[kv[1]] = value;
  }
  return { meta, body: text.slice(match[0].length) };
}

/** The skills of every enabled harness plugin, read where they are installed. */
export function discoverPluginSkills({ cwd, marketplacesRoot } = {}) {
  const skills = [];
  for (const plugin of HARNESS_PLUGINS) {
    const root = enabledPluginDir(plugin, cwd, marketplacesRoot);
    if (!root) continue;
    for (const id of listChildNames(path.join(root, "skills"), true)) {
      const file = path.join(root, "skills", id, "SKILL.md");
      let raw;
      try {
        raw = readFileSync(file, "utf8");
      } catch {
        continue;
      }
      const { meta, body } = parseFrontmatter(raw);
      skills.push({
        id,
        name: meta.name || id,
        // opencode rejects a key that is present but undefined.
        ...(meta.description && { description: meta.description }),
        ...(meta["disable-model-invocation"] === "true" && { autoinvoke: false }),
        path: file,
        content: body,
      });
    }
  }
  return skills;
}

// ---------------------------------------------------------------------------
// Hashing
// ---------------------------------------------------------------------------

export function hashFile(filePath) {
  const h = crypto.createHash("sha1");
  const buf = readFileSync(filePath);
  h.update(filePath.replace(/\\/g, "/"));
  h.update("\0");
  h.update(buf);
  return h.digest("hex");
}

/**
 * Runtime artifacts every synced skill dir can be expected to grow, regardless
 * of what the skill declares for itself. `.git` and `node_modules` are never
 * shipped content, so ignoring them cannot hide a real edit.
 */
const ALWAYS_IGNORED_PATTERNS = [".git", "node_modules"];

/**
 * Runtime artifacts a skill declares for itself, read from the `.gitignore` it
 * ships. Skills already document their own scratch output there (`.tmp/`,
 * `config.json`, `transport.config.json`, `__pycache__/`), so honouring that
 * file beats maintaining a name list here: a new skill is covered by the
 * declaration it already ships.
 *
 * Deliberately partial gitignore semantics, enough for the three shapes these
 * skills use: a bare name, a rooted path, and `X/*` meaning X is runtime.
 * `!` negations and other globs are skipped rather than half-implemented,
 * because an entry this function silently misreads would either hide a hand
 * edit or invent drift. A pattern with those characters is simply not ignored,
 * which is the same behaviour as before this function grew a list.
 *
 * @returns {{anchored: Set<string>, bare: Set<string>}}
 */
function readIgnorePatterns(dirPath) {
  const anchored = new Set();
  const bare = new Set();
  const add = (pattern) => {
    if (pattern.includes("/")) anchored.add(pattern);
    else bare.add(pattern);
  };
  for (const pattern of ALWAYS_IGNORED_PATTERNS) add(pattern);
  let raw;
  try {
    raw = readFileSync(path.join(dirPath, ".gitignore"), "utf8");
  } catch {
    return { anchored, bare };
  }
  for (const line of raw.split(/\r?\n/)) {
    const pattern = line.trim();
    if (!pattern || pattern.startsWith("#")) continue;
    if (pattern.startsWith("!")) continue;
    // `X/*` declares that X's contents are generated, i.e. X itself is
    // runtime. Collapsing it here is what makes the common
    // "ignore this directory's output" spelling work.
    const scope = pattern.endsWith("/*") ? pattern.slice(0, -2) : pattern;
    if (!scope || /[*?[\]]/.test(scope)) continue;
    const normalized = scope.replace(/\\/g, "/").replace(/^\.\//, "").replace(/\/$/, "");
    if (normalized) add(normalized);
  }
  return { anchored, bare };
}

function isIgnored(relPath, name, ignores) {
  if (ignores.bare.has(name)) return true;
  if (ignores.anchored.has(relPath)) return true;
  // A `dir/` pattern ignores everything beneath it, at any depth.
  for (let i = relPath.indexOf("/"); i !== -1; i = relPath.indexOf("/", i + 1)) {
    if (ignores.bare.has(relPath.slice(0, i)) || ignores.anchored.has(relPath.slice(0, i))) {
      return true;
    }
  }
  return false;
}

/**
 * Stable recursive directory SHA1. Contributions: relative path (forward-slash
 * normalized) + file contents, in lexicographic order so the hash is repeatable
 * across platforms. Runtime artifacts (see ALWAYS_IGNORED_PATTERNS and the
 * skill's own `.gitignore`) are excluded, so generating scratch inside a synced
 * skill dir does not read as a hand edit.
 */
export function hashDirectory(dirPath) {
  const h = crypto.createHash("sha1");
  const ignores = readIgnorePatterns(dirPath);
  const stack = [""];
  const collected = [];
  while (stack.length) {
    const rel = stack.pop();
    const abs = path.join(dirPath, rel);
    let entries;
    try {
      entries = readdirSync(abs, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      const entryRel = rel ? `${rel}/${entry.name}` : entry.name;
      if (isIgnored(entryRel, entry.name, ignores)) continue;
      if (entry.isDirectory()) {
        stack.push(entryRel);
      } else if (entry.isFile()) {
        collected.push(entryRel);
      }
    }
  }
  collected.sort();
  for (const entryRel of collected) {
    h.update(entryRel.replace(/\\/g, "/"));
    h.update("\0");
    try {
      h.update(readFileSync(path.join(dirPath, entryRel)));
    } catch {
      // unreadable file -> incorporate placeholder so hash changes
      h.update("<unreadable>");
    }
    h.update("\0");
  }
  return h.digest("hex");
}

export function hashArtifact(absPath) {
  if (!existsSync(absPath)) return "";
  const stat = statSync(absPath);
  return stat.isDirectory() ? hashDirectory(absPath) : hashFile(absPath);
}

// ---------------------------------------------------------------------------
// Manifest I/O
// ---------------------------------------------------------------------------

export function loadManifest(manifestPath) {
  if (!existsSync(manifestPath)) return null;
  try {
    const raw = JSON.parse(readFileSync(manifestPath, "utf8"));
    if (!raw || typeof raw !== "object" || raw.version !== MANIFEST_VERSION) {
      return null;
    }
    return raw;
  } catch {
    return null;
  }
}

export function writeManifest(manifestPath, manifest) {
  mkdirSync(path.dirname(manifestPath), { recursive: true });
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
}

export function emptyManifest() {
  return { version: MANIFEST_VERSION, buckets: {} };
}

// ---------------------------------------------------------------------------
// Agent conversion
// ---------------------------------------------------------------------------

const CLAUDE_TO_OPENCODE_TOOLS = {
  read: "read",
  grep: "grep",
  glob: "glob",
  edit: "edit",
  write: "write",
  bash: "bash",
  webfetch: "webfetch",
  task: "task",
  todowrite: "todowrite",
};

// Tools an agent must not reach unless its Claude definition asked for them.
// OpenCode grants everything by default, so a read-only agent stays read-only
// only if the mutating tools are turned off explicitly.
const OPENCODE_MUTATING_TOOLS = ["edit", "write", "bash", "patch"];

/**
 * Rewrite a Claude agent definition as an OpenCode one.
 *
 * The body (the agent's actual prompt) is carried over verbatim; only the
 * frontmatter differs between the two harnesses:
 *   - OpenCode takes the agent's name from the filename, so `name:` is dropped.
 *   - `mode: subagent` marks it as something another agent delegates to.
 *   - `tools:` becomes a map, with the mutating tools explicitly disabled.
 *   - `model:` is deliberately dropped: Claude's short aliases ("haiku") are not
 *     OpenCode model ids, and guessing a provider here would break the agent on
 *     every setup that does not use that provider.
 */
export function claudeAgentToOpenCode(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  if (!match) return text;
  const [, front, body] = match;

  let description = "";
  let toolsCsv = "";
  for (const line of front.split(/\r?\n/)) {
    const idx = line.indexOf(":");
    if (idx <= 0 || /^\s/.test(line)) continue;
    const key = line.slice(0, idx).trim().toLowerCase();
    const value = line.slice(idx + 1).trim();
    if (key === "description") description = value;
    else if (key === "tools") toolsCsv = value;
  }

  const allowed = new Set();
  for (const raw of toolsCsv.split(",")) {
    const mapped = CLAUDE_TO_OPENCODE_TOOLS[raw.trim().toLowerCase()];
    if (mapped) allowed.add(mapped);
  }

  const lines = ["---"];
  if (description) lines.push(`description: ${quoteYamlValue(description)}`);
  lines.push("mode: subagent");
  if (toolsCsv) {
    lines.push("tools:");
    for (const tool of allowed) lines.push(`  ${tool}: true`);
    for (const tool of OPENCODE_MUTATING_TOOLS) {
      if (!allowed.has(tool)) lines.push(`  ${tool}: false`);
    }
  }
  lines.push("---", "");
  return `${lines.join("\n")}${body.replace(/^\r?\n/, "")}`;
}

function quoteYamlValue(value) {
  const needsQuote = /^[>|&*!%@`{[]|:\s|#|^\s|\s$/.test(value);
  return needsQuote ? `"${value.replaceAll("\\", "\\\\").replaceAll('"', '\\"')}"` : value;
}

// ---------------------------------------------------------------------------
// Custom tools (OpenCode-only, no Claude counterpart)
// ---------------------------------------------------------------------------

function listToolLibRelNames(libDir) {
  const rels = [];
  const stack = [""];
  while (stack.length) {
    const rel = stack.pop();
    const abs = rel ? path.join(libDir, rel) : libDir;
    let entries;
    try {
      entries = readdirSync(abs, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      const entryRel = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) stack.push(entryRel);
      else if (entry.isFile()) rels.push(entryRel);
    }
  }
  return rels.sort();
}

function hashMappedLibFile(absPath) {
  try {
    return hashFile(absPath);
  } catch {
    return "<missing>";
  }
}

/** Source-side hash: tool file + shipped lib dir (or "no-lib" when absent). */
export function hashToolSource(toolPath, libDir) {
  const fileHash = hashFile(toolPath);
  const libHash = libDir && existsSync(libDir) ? hashDirectory(libDir) : "no-lib";
  return `${fileHash}+${libHash}`;
}

/**
 * Target-side hash: deployed tool file + deployed copies of the shipped lib
 * files (by relative name, so unrelated files in the global lib/ are ignored).
 */
export function hashToolTarget(toolTargetPath, libTargetDir, libSourceDir) {
  const fileHash = hashMappedLibFile(toolTargetPath);
  if (!libSourceDir || !existsSync(libSourceDir)) return `${fileHash}+no-lib`;
  const parts = [];
  for (const rel of listToolLibRelNames(libSourceDir)) {
    parts.push(`${rel}=${hashMappedLibFile(path.join(libTargetDir, rel))}`);
  }
  const h = crypto.createHash("sha1");
  h.update(parts.join("\0"));
  return `${fileHash}+${h.digest("hex")}`;
}

// ---------------------------------------------------------------------------
// Sync: commands, agents and custom tools
// ---------------------------------------------------------------------------
//
// The manifest records what each copy looked like when it was written, which is
// what separates a copy we may update or remove from one a person has edited or
// wrote by hand. Only the former is ever touched.

function syncBucket(manifest, bucketKey, sources, kind, report) {
  manifest.buckets ??= {};
  const bucket = (manifest.buckets[bucketKey] ??= {});
  const live = new Set();

  for (const source of sources) {
    const key = `${kind.name}/${source.name}`;
    live.add(key);
    const entry = bucket[key];
    const target = path.join(kind.targetDir, source.name);
    const sourceHash = kind.hashSource(source);
    if (existsSync(target)) {
      if (!entry) {
        // Not ours unless it is byte for byte what we would have written.
        if (!kind.matches(source, target)) {
          report.kept.push(key);
          continue;
        }
      } else if (kind.hashTarget(source, target) !== entry.targetHash) {
        report.kept.push(key);
        continue;
      } else if (entry.sourceHash === sourceHash) {
        continue;
      }
    }
    mkdirSync(kind.targetDir, { recursive: true });
    kind.write(source, target);
    bucket[key] = {
      pluginRef: source.pluginRef,
      kind: kind.name,
      name: source.name,
      sourceHash,
      targetHash: kind.hashTarget(source, target),
      copiedAt: new Date().toISOString(),
    };
    report.copied.push(key);
  }

  // The source is gone (plugin disabled or removed): take back an untouched copy.
  for (const [key, entry] of Object.entries(bucket)) {
    if (live.has(key)) continue;
    const target = path.join(kind.targetDir, entry.name);
    if (existsSync(target)) {
      // A tool's recorded hash also covers its lib files, whose source is gone
      // now; the tool file itself is what gets removed, so compare that part.
      if (hashFile(target) === entry.targetHash.split("+")[0]) {
        rmSync(target, { force: true });
        report.removed.push(key);
      } else {
        report.kept.push(key);
      }
    }
    delete bucket[key];
  }
}

const sameText = (target, text) => readFileSync(target, "utf8") === text;

function commandKind(targetDir) {
  return {
    name: "command",
    targetDir,
    hashSource: (s) => hashFile(s.sourcePath),
    hashTarget: (_s, target) => hashFile(target),
    matches: (s, target) => sameText(target, readFileSync(s.sourcePath, "utf8")),
    write: (s, target) => copyFileSync(s.sourcePath, target),
  };
}

function agentKind(targetDir) {
  const convert = (s) => claudeAgentToOpenCode(readFileSync(s.sourcePath, "utf8"));
  return {
    ...commandKind(targetDir),
    name: "agent",
    matches: (s, target) => sameText(target, convert(s)),
    write: (s, target) => writeFileSync(target, convert(s)),
  };
}

// A tool's companion lib files follow the tool; they stay when it is removed,
// since the global lib/ may serve hand-written tools too.
function toolKind(targetDir, libTargetDir) {
  return {
    name: "tool",
    targetDir,
    hashSource: (s) => hashToolSource(s.sourcePath, s.libDir),
    hashTarget: (s, target) => hashToolTarget(target, libTargetDir, s.libDir),
    matches: (s, target) => sameText(target, readFileSync(s.sourcePath, "utf8")),
    write: (s, target) => {
      copyFileSync(s.sourcePath, target);
      if (!s.libDir || !existsSync(s.libDir)) return;
      for (const rel of listToolLibRelNames(s.libDir)) {
        const to = path.join(libTargetDir, rel);
        mkdirSync(path.dirname(to), { recursive: true });
        copyFileSync(path.join(s.libDir, rel), to);
      }
    },
  };
}

function markdownSources(dir, pluginRef) {
  return listChildNames(dir, false)
    .filter((name) => name.toLowerCase().endsWith(".md"))
    .map((name) => ({ name, pluginRef, sourcePath: path.join(dir, name) }));
}

function runSync(manifestPath, buckets) {
  const manifest = loadManifest(manifestPath) || { version: MANIFEST_VERSION, buckets: {} };
  const report = { copied: [], removed: [], kept: [] };
  for (const [bucketKey, sources, kind] of buckets) syncBucket(manifest, bucketKey, sources, kind, report);
  writeManifest(manifestPath, manifest);
  return report;
}

/** Commands, agents and tools of the enabled harness plugins -> global OpenCode folders. */
export function syncUserPlugins({ cwd, marketplacesRoot, openCodeGlobalRoot } = {}) {
  const root = openCodeGlobalRoot || defaultOpenCodeGlobalRoot();
  const commands = [];
  const agents = [];
  const tools = [];
  for (const plugin of HARNESS_PLUGINS) {
    const dir = enabledPluginDir(plugin, cwd, marketplacesRoot);
    if (!dir) continue;
    const ref = `${plugin}@${MARKETPLACE}`;
    commands.push(...markdownSources(path.join(dir, "commands"), ref));
    agents.push(...markdownSources(path.join(dir, "agents"), ref));
    const toolsDir = path.join(dir, "opencode-tools", "tools");
    for (const name of listChildNames(toolsDir, false)) {
      if (!name.endsWith(".ts")) continue;
      tools.push({
        name,
        pluginRef: ref,
        sourcePath: path.join(toolsDir, name),
        libDir: path.join(dir, "opencode-tools", "lib"),
      });
    }
  }
  return runSync(path.join(root, MANIFEST_FILENAME), [
    ["userScope-commands", commands, commandKind(path.join(root, "command"))],
    ["userScope-agents", agents, agentKind(path.join(root, "agent"))],
    ["userScope-tools", tools, toolKind(path.join(root, "tools"), path.join(root, "lib"))],
  ]);
}

/** The vault's own `.claude/agents` -> `.opencode/agent`. */
export function syncVaultAgents(cwd) {
  const sources = markdownSources(path.join(cwd, ".claude", "agents"), "(vault-local)");
  const manifestPath = path.join(cwd, ".opencode", MANIFEST_FILENAME);
  if (sources.length === 0 && !existsSync(manifestPath)) return { copied: [], removed: [], kept: [] };
  return runSync(manifestPath, [
    ["projectScope-agents", sources, agentKind(path.join(cwd, ".opencode", "agent"))],
  ]);
}

// ---------------------------------------------------------------------------
// Persona injection (read-only mirror of plugins/persona/hooks/)
// ---------------------------------------------------------------------------

const PERSONA_VALID_LEVELS = ["light", "normal", "heavy"];
const PERSONA_DEFAULT_CHARACTER = "genshijin";
const PERSONA_DEFAULT_LEVEL = "normal";
const PERSONA_CHARACTER_ID_RE = /^[a-z0-9][a-z0-9_-]{0,31}$/;
const PERSONA_LEVEL_HEADING_RE = /^##[ ]+(?:レベル|Level)[ ]*[:：][ ]*(.+?)[ ]*$/i;
const PERSONA_MAX_CONFIG_BYTES = 8 * 1024;
const PERSONA_MAX_CHARACTER_BYTES = 256 * 1024;

export function personaClaudeDir() {
  return process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), ".claude");
}

export function personaPluginRoot(marketplacesRoot) {
  return pluginDir("persona", marketplacesRoot);
}

/** Read a small config/content file; refuse symlinks, non-files, oversize. */
function readPersonaFile(target, maxBytes) {
  try {
    const st = lstatSync(target);
    if (st.isSymbolicLink() || !st.isFile() || st.size > maxBytes) return null;
    return readFileSync(target, "utf8");
  } catch {
    return null;
  }
}

function parsePersonaState(raw) {
  if (typeof raw !== "string" || !raw) return null;
  const value = raw.trim().toLowerCase();
  if (value === "off") return { enabled: false, character: null, level: null };
  const [character, level = PERSONA_DEFAULT_LEVEL] = value.split(":");
  if (!PERSONA_CHARACTER_ID_RE.test(character)) return null;
  if (!PERSONA_VALID_LEVELS.includes(level)) return null;
  return { enabled: true, character, level };
}

function personaStateFromConfigObject(obj) {
  if (!obj || typeof obj !== "object") return null;
  if (obj.enabled === false) return { enabled: false, character: null, level: null };
  const character = typeof obj.character === "string" ? obj.character.toLowerCase() : null;
  const level = typeof obj.level === "string" ? obj.level.toLowerCase() : PERSONA_DEFAULT_LEVEL;
  if (!PERSONA_CHARACTER_ID_RE.test(character)) return null;
  if (!PERSONA_VALID_LEVELS.includes(level)) return null;
  return { enabled: true, character, level };
}

function readPersonaConfigFile(target) {
  const raw = readPersonaFile(target, PERSONA_MAX_CONFIG_BYTES);
  if (raw === null) return null;
  try {
    return personaStateFromConfigObject(JSON.parse(raw));
  } catch {
    return null;
  }
}

/** Persisted persona state: PERSONA_DEFAULT env, then persona.json, then default. */
export function readPersonaState(claudeDir) {
  const dir = claudeDir || personaClaudeDir();
  const envRaw = process.env.PERSONA_DEFAULT;
  if (envRaw) {
    const parsed = parsePersonaState(envRaw);
    if (parsed) return { state: parsed, origin: "env" };
  }
  const own = readPersonaConfigFile(path.join(dir, "persona.json"));
  if (own) return { state: own, origin: "config" };
  return {
    state: { enabled: true, character: PERSONA_DEFAULT_CHARACTER, level: PERSONA_DEFAULT_LEVEL },
    origin: "default",
  };
}

/** Flat `key: value` frontmatter only, mirroring the Claude hook parser. */
function parsePersonaFrontmatter(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
  if (!match) return { meta: {}, body: text };
  const meta = {};
  for (const line of match[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z_][A-Za-z0-9_]*)\s*:\s*(.*)$/.exec(line);
    if (!kv) continue;
    let value = kv[2].trim();
    if (value.length > 1 &&
      ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'")))) {
      value = value.slice(1, -1);
    }
    meta[kv[1]] = value;
  }
  return { meta, body: text.slice(match[0].length) };
}

function loadPersonaCharacterFrom(dir, id, origin) {
  const raw = readPersonaFile(path.join(dir, id, "character.md"), PERSONA_MAX_CHARACTER_BYTES);
  if (raw === null) return null;
  const { meta, body } = parsePersonaFrontmatter(raw);
  if (!PERSONA_CHARACTER_ID_RE.test(meta.id) || meta.id !== id) return null;
  return {
    id,
    origin,
    name: meta.name || id,
    statusline: meta.statusline || meta.name || id,
    reminder: meta.reminder || "",
    body,
    levels: {
      light: meta.level_light || "light",
      normal: meta.level_normal || "normal",
      heavy: meta.level_heavy || "heavy",
    },
  };
}

/** Character discovery across project, user, and bundled layers (first wins). */
export function discoverPersonaCharacters({ cwd, claudeDir, pluginRoot } = {}) {
  const dir = claudeDir || personaClaudeDir();
  const root = pluginRoot || personaPluginRoot();
  const layers = [
    path.join(cwd || process.cwd(), ".claude", "personas"),
    path.join(dir, "personas"),
    path.join(root, "characters"),
  ];
  const found = new Map();
  for (const layer of layers) {
    let entries;
    try {
      entries = readdirSync(layer, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const id = entry.name;
      if (id.startsWith("_") || !PERSONA_CHARACTER_ID_RE.test(id)) continue;
      if (found.has(id)) continue;
      const character = loadPersonaCharacterFrom(layer, id, layer);
      if (character) found.set(id, character);
    }
  }
  return found;
}

/**
 * Keep the "## レベル: <label>" (or "## Level: <label>") section matching the
 * active level and drop the other two. Mirrors the Claude hook filter exactly:
 * an unrecognised level heading is kept, and any other "## " heading resets
 * the skip, so author content is never silently swallowed.
 */
export function filterPersonaLevelSections(body, keepLabel, allLabels) {
  const lines = String(body).split(/\r?\n/);
  const out = [];
  let skipping = false;
  for (const line of lines) {
    const heading = PERSONA_LEVEL_HEADING_RE.exec(line);
    if (heading) {
      const label = heading[1];
      if (label === keepLabel) {
        skipping = false;
        out.push(line);
      } else if (allLabels.includes(label)) {
        skipping = true;
      } else {
        skipping = false;
        out.push(line);
      }
      continue;
    }
    if (/^##\s+/.test(line)) skipping = false;
    if (!skipping) out.push(line);
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

function readPersonaCoreFile(pluginRoot, name) {
  try {
    const raw = readFileSync(path.join(pluginRoot, "core", name), "utf8");
    const firstSection = raw.indexOf("\n## ");
    return firstSection === -1 ? raw.trim() : raw.slice(firstSection + 1).trim();
  } catch {
    return "";
  }
}

/** Resolve what should be in effect; mirrors resolveActive without the session flag. */
export function resolvePersonaActive({ cwd, claudeDir, pluginRoot } = {}) {
  const characters = discoverPersonaCharacters({ cwd, claudeDir, pluginRoot });
  const persisted = readPersonaState(claudeDir);
  const state = persisted.state;
  const warnings = [];

  if (!state.enabled) {
    return { enabled: false, characters, character: null, level: null, warnings };
  }

  let character = characters.get(state.character);
  let level = state.level;

  if (!character) {
    warnings.push(
      `キャラクター "${state.character}" が見つかりません。Personaタブで一覧を確認してください。` +
      `暫定的に ${PERSONA_DEFAULT_CHARACTER} を使用します。`,
    );
    character = characters.get(PERSONA_DEFAULT_CHARACTER) || null;
  }

  if (!PERSONA_VALID_LEVELS.includes(level)) level = PERSONA_DEFAULT_LEVEL;

  if (!character) {
    warnings.push("利用できるキャラクターが1つもありません。プラグインの導入状態を確認してください。");
    return { enabled: false, characters, character: null, level: null, warnings };
  }

  return { enabled: true, characters, character, level, warnings };
}

/** SessionStart-equivalent block. The switch line names the Persona tab, not /persona. */
export function composePersonaFull(active, pluginRoot, cwd) {
  const { character, level } = active;
  const levelLabel = character.levels[level] || level;
  const allLabels = PERSONA_VALID_LEVELS.map((id) => character.levels[id]);
  const characterBody = filterPersonaLevelSections(character.body, levelLabel, allLabels);
  const compression = filterPersonaLevelSections(
    readPersonaCoreFile(pluginRoot, "compression.md"),
    level,
    PERSONA_VALID_LEVELS,
  );
  const boundaries = readPersonaCoreFile(pluginRoot, "boundaries.md");

  const parts = [];
  if (active.warnings.length) parts.push(active.warnings.join("\n"));
  parts.push(
    `ペルソナ有効 — ${character.name}（${levelLabel}）\n` +
    "切替・解除はPersonaタブまたはClaude Codeの /persona で行う（このセッションでは次メッセージから反映）",
  );
  parts.push(`# キャラクター: ${character.name}\n\n${characterBody}`);
  if (compression) parts.push(`# 圧縮ルール\n\n${compression}`);
  if (boundaries) parts.push(`# 境界\n\n${boundaries}`);
  try {
    // The sentinel alone is not proof: uninstalling/disabling genshijin leaves
    // the file behind, which used to keep the WARNING firing forever (T-0361).
    // Warn only while the plugin is live-enabled.
    const genshijinEnabled = [...readEnabledPluginRefs(cwd)].some((ref) =>
      ref.toLowerCase().startsWith("genshijin@"),
    );
    if (genshijinEnabled && existsSync(path.join(personaClaudeDir(), ".genshijin-active"))) {
      parts.push(
        "WARNING: genshijin プラグインが同時に有効です。両方が毎ターン別々の口調指示を " +
        "注入するため、口調が安定しません。どちらか一方を無効にしてください。",
      );
    }
  } catch {
    // never break the chat over a presence check
  }
  return parts.join("\n\n");
}

/** Per-turn one-liner, mirroring the Claude UserPromptSubmit reminder. */
export function composePersonaReminder(active) {
  const levelLabel = active.character.levels[active.level] || active.level;
  const reminder = active.character.reminder ||
    `${active.character.name}の口調を維持。コード/コミット/PR/破壊的操作の確認は通常日本語。`;
  return `ペルソナ有効 (${active.character.name}/${levelLabel})。${reminder}`;
}

/**
 * Resolve the persona injection for one opencode message, or null when silent:
 * plugin not user-enabled, state disabled, or no character available.
 * Reads live every call so Persona-tab switches apply on the next message.
 */
export function resolvePersonaInjection({ cwd, marketplacesRoot } = {}) {
  if (!isPluginEnabled("persona", cwd)) return null;
  const claudeDir = personaClaudeDir();
  const pluginRoot = personaPluginRoot(marketplacesRoot);
  const active = resolvePersonaActive({ cwd, claudeDir, pluginRoot });
  if (!active.enabled || !active.character) return null;
  return {
    characterName: active.character.name,
    level: active.level,
    full: composePersonaFull(active, pluginRoot, cwd),
    reminder: composePersonaReminder(active),
  };
}

// ---------------------------------------------------------------------------
// Misc helpers
// ---------------------------------------------------------------------------

function listChildNames(dir, dirsOnly) {
  try {
    return readdirSync(dir, { withFileTypes: true })
      .filter((e) => (dirsOnly ? e.isDirectory() : e.isFile()))
      .map((e) => e.name)
      .sort();
  } catch {
    return [];
  }
}
