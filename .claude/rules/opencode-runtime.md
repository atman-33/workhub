---
description: Checks and invariants for the vault-template OpenCode runtime
paths:
  - "vault-template/.opencode/**"
  - "vault-template/opencode.json"
---

# vault-template OpenCode runtime

- After editing any `.ts` under `vault-template/.opencode/plugins/`, run
  `npm run check:opencode` and confirm it passes. After editing any `.mjs`
  under `.opencode/scripts/` or `.opencode/mcp/`, run `node --check <file>`.
- These files are deployed into user vaults (copy-if-missing via
  `init_vault`) and run there with **no node_modules**: plugins import the
  `Plugin` value from `@opencode/plugin` (host-resolved at runtime; the root
  `devDependencies` pin exists so `check:opencode` typechecks) and Node
  built-ins, never other runtime npm dependencies.
- Every plugin is `export default Plugin.define({ id, setup })` with a single
  default export (no `server` alias). Inside `setup`: the workspace root is
  `ctx.location.directory`; session injection uses
  `ctx.session.hook("prompt")` (prepend to `event.prompt.text`) and
  `ctx.session.hook("context")` (push to `event.system`); tool-result guidance
  uses `ctx.tool.hook("execute.after")` with `appendTextToToolContent()` from
  `lib/project-context-core.ts`; custom tools use `ctx.tool.transform`; skills use `ctx.skill.transform`; a
  guard asks through `ctx.permission.assert` with its own action, which an
  `evaluate` hook sets to `ask` (permissions default to allow);
  `session.idle` uses `ctx.event.subscribe`; shell env uses
  `ctx.shell.hook("create.before")`. Session identity and transcripts go
  through `readSessionIdentity` / `isChildSession` / `readSessionMessages`
  from the lib — never `ctx.client.session` shapes or `event.properties`.
- A host without the expected vault state must make the plugin no-op, not fail
  to load: return early when there is no vault, no decision policy, or no
  engine. There is no dynamic-`import()` degradation path — opencode
  1.18.35+ loads only V2, so the API itself is guaranteed.
- Every relative import in `vault-template/.opencode/` must carry an explicit
  file extension (`.ts` for sibling sources, `.mjs` for the sync core).
  The opencode CLI runs plugins under Bun (which resolves extensionless
  imports) but Desktop's sidecar runs them under plain Node (which does not),
  so an extensionless import loads in CLI sessions and fails silently on
  Desktop (T-0314).
- The same split bites child processes: never spawn a `.mjs` helper with
  `process.execPath`. Under Desktop's sidecar it is Node; under the CLI it is
  the Bun-compiled `opencode(.exe)` itself, which prints its usage and exits 1.
  Use `nodeExecutable()` from `lib/project-context-core.ts`. OpenCode never
  captured a single memory because of this (T-0371).
- The Claude plugins are the single source. Never re-implement a hook's check or
  text in TypeScript: run the script through `plugins/lib/hook-bridge.ts` and
  translate the answer. A change to a hook's stdin / stdout contract has to keep
  `src/lib/opencode-hook-bridge.test.ts` passing.
- Never ship or copy skills into `vault-template/.opencode/`;
  `claude-skills-plugin.ts` registers them from the enabled plugins.
  Commands, agents and tools are copied at startup by
  `claude-plugin-sync-plugin.ts`; agents are rewritten into OpenCode's
  frontmatter on the way (`claudeAgentToOpenCode` in the sync core).
- Which plugins are on comes from `enabledPluginDir()` in the sync core; do not
  read `enabledPlugins` anywhere else.
- serena is not in `vault-template/opencode.json` (T-1359); it is opt-in
  through the `mcp-serena` plugin. Its launcher
  (`plugins/mcp-serena/mcp/serena-mcp-launcher.mjs`) must keep `--python 3.11`
  (3.12+ breaks with an OpenSSL error).
- A skill registered with `ctx.skill.transform` loses to a file of the same id
  in an OpenCode skill folder, and one carrying an `undefined` key is dropped
  silently. Check registration on a real run with an empty `XDG_CONFIG_HOME`;
  `ctx.skill.list()` called from `setup` runs before the folders are read.
