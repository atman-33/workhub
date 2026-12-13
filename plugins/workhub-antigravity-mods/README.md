# workhub-antigravity-mods

Antigravity MCP App plugin for a [workhub](https://github.com/atman-33/workhub) vault.
Brings the `workhub-claude-mods` task board experience to Antigravity's **auxiliary pane (`aux_pane`)** and **left sidebar (`global`)** using the official `@modelcontextprotocol/ext-apps` SDK.

## Features

- **Task Board (`aux_pane` + `global`)**: Lists `Doing`, `Review`, `ToDo`, optional `Inbox`, and today's `Done` tasks sorted by `order` then `id`.
- **Project Filter & Search**: Persists the active project filter and Inbox toggle in `${PLUGIN_DATA}/prefs.json`.
- **Blocked & Dependency Badges**: Shows `blocked` days/note and unresolved `depends_on` (`waitingOn`) predecessors.
- **Status Updates**: Delegates status changes, block/unblock, and archive to the installed `workhub` plugin's `task-cli.mjs`.
- **Note Opening**: Click a task ID or backlog icon (`▤`) to open the file in Antigravity's side pane (`toggle-aux-pane`), or `Obs` to open in Obsidian.
- **Chat Integration (`aux_pane`)**:
  - `▶` sends a message to start the task in the active conversation (`app.sendMessage`).
  - `📎` attaches the task summary to the user's next message (`app.updateModelContext`).

## Setup & Build

From the repository or a `workhub-marketplace` clone:

```bash
node plugins/workhub-antigravity-mods/deploy.mjs
```

`deploy.mjs` installs runtime dependencies (`npm ci --omit=dev` when `node_modules` is missing, or `npm run build` if `ui/dist/app.html` is absent) and copies the plugin files into `~/.gemini/config/plugins/workhub-antigravity-mods` (real files, not a symlink/junction) so Antigravity discovers it automatically. You can also deploy or update it from the workhub app's **Plugins** tab.

Pass `--build` to force rebuilding the UI bundle, or `--with-deps` to force re-copying `node_modules`.

## Test

```bash
npm test
```
