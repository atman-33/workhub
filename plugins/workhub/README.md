# workhub plugin

Claude Code plugin for the [workhub](../../README.md) task board. Lets an AI
agent list, start, and report tasks stored as Markdown + frontmatter in the
workhub Obsidian vault.

## Skills

| Skill | Description |
|-------|-------------|
| `task-list` | List and filter tasks from the vault (via `_ai/index/tasks.json`, falling back to `tasks/` frontmatter) |
| `task-start` | Mark a task `doing`, load its body as working context, resolve the target repository |
| `task-report` | Record results: raw report to `_ai/logs/`, polished notes to `projects/`/`knowledge/`, update the task's `## Results` and set `status: review` |
| `task-handoff` | Recommend continuing a freshly filed task here or in a new session, and hand it off as a Claude Desktop chip (`spawn_task`) |
| `task-chain` | Run an ordered list of tasks back to back, one subagent per task; the owner picks up front how `confirm: true` and PR merging are handled |
| `task-orchestrate` | Triage many tasks, within one project or across several: advise on order, parallelism and worktree use, then dispatch the approved ones through `task-handoff` / `task-chain` |
| `task-sequence` | Put the open tasks in the order they should run (dependencies, blocks, priority, due) and write it with `task-cli reorder` / `move`, so the mods sidebar and the app board show it |
| `vault-init` | Expand `vault-template/` into a new workhub vault |
| `auto-memory-to-wiki` | Move this machine's Claude Code auto-memory into the wiki, one home per entry, with a mapping table in `_ai/logs/` |
| `memory-notes-to-wiki` | Fold the old `memory/notes/` decision notes into wiki pages (each project's `design/`, or `memory/wiki/`), one run per project, originals moved to `archive/memory-notes/` with a mapping table |
| `wiki-ingest` | Take material in: an outside source goes to `memory/sources/` and into the wiki; the owner's own `inbox/` notes are filed into `projects/`/`knowledge/`/`archive/`, with tasks proposed for actionable items |
| `wiki-query` | Answer from the wiki, then sources, then past conversations, and write good answers back as pages |
| `wiki-lint` | Health check: broken links, orphans, contradictions, stale statements, duplicates; fixes the safe ones and logs the rest as proposals |
| `project-docs-audit` | Audit where one project keeps its documents: misplaced design notes, missing area indexes, stale drafts, overlaps, broken links. Reports numbered candidates, fixes only the ones picked |
| `kb-index` | Update the zone `_index.md` files (smart diff by default, `--full` rebuild) |
| `vault-migrate` | Migrate another Obsidian vault into the workhub vault — copy-only, with scripted delta-zero verification (user-invoked only) |
| `setup-project-context` | Scaffold or show `.claude/project-context.json` — the file the harness hooks below read (user-invoked only) |
| `setup-rules-ex` | Scaffold the `rules-ex` extended-rules infrastructure the `inject-extended-rules` hook reads (user-invoked only) |
| `capture-rule` | Route a durable insight by *when it has to arrive*: a repo's `.claude/rules` or the harness's `rules-ex` when it must fire on touching a path, the vault's wiki otherwise |

The last three live here rather than in `engineering` because every file they
write is read by this plugin's harness hooks: a setup step for a required
plugin must not sit inside an optional one. `engineering`'s `setup-all`
delegates to the first two.

## Hooks

| Hook | Trigger | Purpose |
|------|---------|---------|
| `profile-inject` | SessionStart | Point the session at the owner's `memory/identity/` — `decision-policy.md`, `decision-log.md` and `about-me.md` |
| `local-instructions-budget` | SessionStart | Warn when the vault's `CLAUDE.local.md` exceeds 4 KB; silent otherwise |
| `harness/inject-project-context` | SessionStart | Inject the app's registered projects — see [Harness hooks](#harness-hooks) |
| `harness/inject-target-rules` | PreToolUse (Read/Edit/Write) | Inject a sibling repository's `CLAUDE.md` and `.claude/rules` |
| `harness/inject-extended-rules` | PreToolUse (Read/Edit/Write) | Inject the vault's `.claude/rules-ex` rules that target other repositories |
| `vault-write-guard` | PreToolUse (Write) | Refuse to overwrite an existing note in the vault's human zone |
| `secretary-gate` | PreToolUse (AskUserQuestion) | Consult the `secretary` agent before a question reaches the owner (off by default) |
| `secretary-consulted` | PostToolUse (Task) | Record that the secretary was consulted |
| `task-sync-reminder` | Stop | Remind to run `task-report` if a started task was left unreported |

## Vault contract

Skills follow the rules in the vault's `CLAUDE.md`: AI may only transition
`todo → doing → review` (never `done`), may only change `status`, `updated`,
and the `## Results` section of a task file, and must keep raw logs in `_ai/`.

The vault path is resolved in this order:

1. `WORKHUB_VAULT` environment variable
2. the current directory, when it is itself a vault (has `tasks/` and `_ai/`)
3. `vault_path` in `~/.workhub/config.json` (the pre-0.49
   `%APPDATA%\workhub\config.json` is still read as a fallback) — **but only
   while the current directory is inside that vault**

That last condition is what makes this plugin safe to install at user scope.
Its hooks run in every session on the machine, and the app's config resolves a
vault from anywhere; without the check, a session in an unrelated repository
would get the owner's profile injected and its prompts answered against
someone else's context. Resolving to nothing outside the vault makes every hook
here no-op exactly as it does on a machine with no vault at all.

The skills and the CLI scripts (`scripts/task-cli.mjs`, `scripts/comms-cli.mjs`)
deliberately keep the unconditional fallback: an explicit command should find
the vault from wherever it is run.

## Session markers and cross-session messaging

`task-start` records which task a session is working in
`<vault>/_ai/state/sessions/<session-id>.json` (a vault that has not run the
workhub vault-upgrade skill's migration 002 still has this under the
pre-T-0390 `_ai/memory/`, and as of T-0392 nothing falls back there any
more — new markers simply start under `_ai/state/`), one file per session,
keyed by the `CLAUDE_CODE_SESSION_ID` that Claude Code exports to every
subprocess. The
marker also carries `host_session_id` (`CLAUDE_CODE_HOST_SESSION_ID`) — the
address the desktop app's `send_message` tool takes.

This replaced a single shared `_ai/memory/active-task.json` (now `_ai/state/active-task.json`). That file could
only describe one session, so under two parallel sessions the second
`task-start` overwrote the first's marker: the Stop-hook reminder named the
wrong task, and the memory engine filed a transcript under a task the session
had never touched. `scripts/task-cli.mjs` removes the old file the next time a
task is started; nothing reads it any more.

Because the markers are per session, the folder is also a directory of who is
working what:

```bash
node scripts/task-cli.mjs sessions
```

`task-report` clears the marker for the task it reports, but a session that ends
without reporting — an interrupt, a crash, a task left `doing` — leaves its own
behind. The CLI sweeps those away whenever it starts, reports or lists, and it
only drops what is provably dead: a marker whose task has left `doing`
(reported, marked done by hand, archived, or deleted), and the marker another
session left for a task this one has just started, since one task is worked by
one session at a time.

Nothing is dropped on age. What survives the sweep is one row per task that is
still `doing`, whose session died, and which nobody has picked up or closed —
and that row is true: such a task really is in progress and unowned. It goes
away the moment the owner closes it or another session takes it over, so the
cleanup follows what people do rather than a clock. A liveness check by pid, a
`SessionEnd` hook and an age threshold were all considered and rejected;
`lib/session-marker.mjs` records why.

One session hands a finding to another by looking the task up there and sending
to that address — the transport is the harness's own, this plugin only supplies
the directory. Send a link to the deliverable note plus the reason it matters,
never the contents: the vault is the durable channel, and a session that is not
running has no address at all. `task-start` documents the procedure.

Readers of the marker (`hooks/task-sync-reminder.mjs`, `scripts/task-cli.mjs`)
share `lib/session-marker.mjs` so the key is derived in exactly one place. A
session that exports no id — an OpenCode run, a bare terminal — falls into a
single `default` marker, which is also why it shows as `(not addressable)`.

The `memory` plugin also reads markers, to file a session's chunks under the
task that session is working. It cannot import this module — Claude Code caches
each plugin by its own version — so it carries the read path as a copy, pinned
against this file by `plugins/memory/copies.test.mjs`. The marker's location and
key derivation are a contract between the two plugins, not an implementation
detail of either.

## Harness hooks

`hooks/harness/` holds the three hooks that wire the workhub app to a session.
They came from the `engineering` plugin, and moving them is what let that plugin
stop being required: they are the only readers of the `.claude/project-context.json`
the app writes, so the app depends on *this* plugin and on nothing else.

Like every other hook here, they inject nothing when the file they read is
absent — a machine with no vault and no configured project sees no difference.

### SessionStart hook: project context injection

On every session start, the plugin injects a `<project-context>` XML block into
Claude's context containing your registered project paths. This mirrors the kind of "active project context" you may have wired up
manually with a `settings.json` hook, but ships with the plugin and works on both
Windows and WSL.

The hook is `node`-based, so it runs identically on Windows, WSL, and macOS with
no platform-specific wrapper. It reads a per-project config file and is silent
(injects nothing) when that file is absent — it never nags an unconfigured
project.

Whenever it does inject context, the exact injected block is also shown to you as
a `systemMessage` in the transcript, so you can confirm the intended context was
injected. (A missing config still shows nothing.)

#### Configuration

In a vault, the workhub app writes `.claude/project-context.json` itself from
the repositories registered in its **Repos** tab — there is nothing to do by
hand. Elsewhere, create it in the project root: copy
[`hooks/harness/project-context.example.json`](hooks/harness/project-context.example.json),
or run this plugin's `setup-project-context` skill.

```json
{
  "postToolFormatCommands": [
    "npm run format"
  ],
  "projects": [
    {
      "name": "workhub",
      "path": "C:/repos/workhub",
      "summary": "Claude Code plugin marketplace",
      "postToolFormatCommands": [
        "npm run format",
        "npm run lint -- --fix"
      ]
    },
    {
      "name": "my-app",
      "path": "C:/repos/my-app",
      "postToolFormatCommands": ["npm run format"]
    }
  ]
}
```

- `postToolFormatCommands` and `projects` are both optional. Omit any and the relevant hook skips that part;
  a missing file injects nothing.
- `postToolFormatCommands` is read by the `engineering` plugin's PostToolUse
  hook, not by this one. It can be declared either at the top level (global
  default for all registered targets) or inside each `projects[]` entry
  (project-specific override). The per-project value wins when both are present.
  Commands run best-effort, sequentially, after Claude `Edit`/`Write`
  operations for files under a registered **target** project outside the
  current cwd. They run in that target project's root, and the hook emits a
  `systemMessage` showing exactly which commands ran and whether each one
  succeeded.
- `name` defaults to `path` when omitted; `summary` is optional.
- A sibling repo's own guidance (`CLAUDE.md`/`AGENTS.md` and `.claude/rules`) is
  injected lazily by the PreToolUse hook when you actually touch that repo's
  files — see [PreToolUse hook](#pretooluse-hook-target-repo-guidance-injection)
  below.

This produces:

```xml
<project-context>
  <registered-projects>
    <project name="workhub" path="C:/repos/workhub">
      <summary>Claude Code plugin marketplace</summary>
    </project>
    <project name="my-app" path="C:/repos/my-app" />
  </registered-projects>
</project-context>
```

### PreToolUse hook: target-repo guidance injection

Claude Code only loads memory/rules from the current working directory hierarchy
(upward) plus cwd subdirectories. When you launch the harness in one repo and use
it to develop a **sibling** repo, that sibling's `CLAUDE.md`/`AGENTS.md` and
`.claude/rules/*.md` are never loaded — they live outside the cwd tree. A `node`-based hook
([`hooks/harness/inject-target-rules.mjs`](hooks/harness/inject-target-rules.mjs))
closes that gap by reproducing the native memory/rule loading for sibling repos.

On every `Read`, `Edit`, or `Write`, the hook resolves the touched file against
the registered projects in `.claude/project-context.json`. When the file lives
under a sibling project root (never the cwd itself — that guidance loads
natively), it injects three things via `additionalContext`:

1. **`<target-project-instructions>`** — the repo's root instruction file
   (`CLAUDE.md` preferred, else `AGENTS.md`), **full text**, injected at most once
   per session per repo. This replaces the old `instructions` path attribute on
   `<project-context>`: instead of just pointing Claude at the file, the content is
   loaded automatically the moment you touch the repo.
2. **`<target-project-rules>`** — the repo's `.claude/rules/*.md` whose `paths:`
   front matter glob-matches the touched file (rules without `paths` always
   apply). Each rule is injected at most once per session, so a path-scoped rule
   still injects the first time a matching file is touched, without re-injecting on
   every subsequent call.
3. **`<target-project-skills>`** — a catalog of the repo's
   `.claude/skills/<name>/SKILL.md`: name, description and path, one line each,
   injected once per session per repo. A hook cannot register a skill with the
   Skill tool, so the catalog tells Claude the skills exist and to read the
   `SKILL.md` when one applies. Skill bodies are never injected.

#### Nested repositories

Repositories nest. A full-stack repo may hold `frontend/` and `backend/` as
repositories of their own, with the cross-cutting guidance at the outer level and
the local guidance inside — and both apply. So the hook resolves a **chain**
rather than a single repo:

- every registered root that owns the touched file, **plus**
- any unregistered ancestor above the outermost of them that both is a repository
  (`.git`) and carries guidance (`CLAUDE.md`, `AGENTS.md` or `.claude/`), walking
  up at most three levels and stopping at the home directory and the drive root.

The chain is ordered outermost first, so the innermost, most specific guidance
lands closest to the request. The `.git` gate is what keeps a plain container
directory such as `C:/repos` out of the chain. Set `"ancestorRules": false` in
`.claude/project-context.json` to consider registered roots only.

De-duplication uses a temp-dir sentinel keyed by session and file. Whenever it
injects, the hook also surfaces a one-line `systemMessage` summary in the
transcript (e.g. `🔎 target-rules: full-stack-repo — CLAUDE.md (full) + rules:
monorepo.md + skills: deploy-stack | frontend — CLAUDE.md (full)`) so you can see
at a glance which repositories, instruction files, rules and skills were injected.
The full text only goes to Claude's context, not the transcript. The hook is
failure-tolerant and silent (injects nothing) for cwd-local files, unregistered
paths, or repos without the relevant files.

The matching logic lives in
[`hooks/harness/target-rules-core.mjs`](hooks/harness/target-rules-core.mjs)
(unit-tested in `target-rules-core.test.mjs`); the hook script itself only does
I/O. OpenCode runs this same script through
`vault-template/.opencode/plugins/lib/hook-bridge.ts` in the workhub repo, so the
stdin / stdout contract is shared by both harnesses.

