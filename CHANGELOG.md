# Changelog

## 0.190.1 (2026-12-28)

- **Double-tapping Ctrl to open the Clips picker is stricter.** Both taps now have to be quick (held at most 200 ms each, with at most 300 ms between them) instead of sharing the system's 500 ms double-click time — and the first tap counts only if it was short too, where before a long Ctrl hold followed by one quick tap already opened the picker. The gesture itself is unchanged.
- **The mods Today view can fold away finished items** (PR #547). A fold toggle collapses the done groups so the open work stays in view, and wheel scrolling in the pane no longer snaps back toward the top of the timeline.
- **The mods pane's remaining labels are in English** (PR #548). The fold toggle and the other stragglers that still showed Japanese now match the rest of the pane. `workhub-claude-mods` is 0.18.1; update the plugin and restart Claude Desktop.

## 0.190.0 (2026-12-24)

- **Agents in any vault now know how to write the daily schedule** (PR #546). The Today timeline of the mods Tasks pane reads `daily-schedule/YYYY-MM-DD.md`, but nothing told an agent the line format. The vault template now ships a `daily-schedule.md` rule that loads when a file in that folder is touched: `- HH:MM-HH:MM [Label] Title`, with `[MTG]` kept for real meetings. Existing vaults get it on the next template update.
- **The Today timeline no longer calls every schedule entry a meeting** (PR #545). A line may now start with `[Label]`, shown as written (`MTG` in yellow, `休憩` in gray, others in blue), and a line without one gets no label. Tag your real meetings `[MTG]`.
- **Today lists the inbox and can be discussed with Claude** (PR #544). With the Inbox toggle on, inbox tasks are listed under Unscheduled, so spare time can be filled from them; a task timed for today is on the timeline even while still in the inbox. A new `相談` button attaches the rest of the day, free slots included, to the next prompt. Schedule rows are now as tall as task rows.
- **The mods Tasks pane keeps its row buttons side by side again** (PR #543). On Claude Desktop the backlog, attach and `⋯` controls had stacked vertically in both views. `workhub-claude-mods` is 0.17.0; update the plugin and restart Claude Desktop.

## 0.189.0 (2026-12-24)

- **Configurable working hours (`work_hours`) in Settings** (T-1849). Settings → General now carries a vault-scoped Working hours picker (`HH:MM`–`HH:MM`, default `09:00-18:00`, stored in `<vault>/.workhub/settings.json`) so the Today timeline can compute free slots against each owner's own workday.

## 0.188.0 (2026-12-24)

- **Tasks can now carry a planned start time (`scheduled`) and optional estimated duration (`duration`)** (T-1845). The task editor's Optional section reuses `DateTimePicker` for `scheduled` (`YYYY-MM-DD HH:MM`, local time) and adds a `duration` (minutes) field with quick presets (`30m` / `60m` / `90m` / `120m`). Both fields round-trip in task frontmatter (omitted when unset), appear in `_ai/index/tasks.json`, display on Kanban cards and list rows, and are supported by `task-cli.mjs` (`--scheduled` / `--duration`) and `vault-template/.claude/rules/tasks.md`. The `workhub` plugin is 0.68.0.

## 0.187.0 (2026-12-24)

- **Mark all visible Review tasks as Done in one click** (T-1844). The Review column header on the Kanban board (both flat and grouped by project) now carries a bulk-complete button beside its task count, matching the Done column's bulk-archive button. Clicking it asks for confirmation and moves every currently visible Review task to `done` (stamping `completed` as usual).

## 0.186.0 (2026-12-20)

- **The Clips tab can reload `~/.workhub/clips.json`, and each snippet can copy an improvement prompt.** The tab loaded the list once at startup and stayed mounted while hidden, so edits made outside the app (by an AI agent, say) never showed up — and saving the stale list would have overwritten them. A refresh button in the toolbar now re-reads the file, asking first when there are unsaved edits to discard. Each snippet row also gains a copy button that puts a Japanese prompt on the clipboard asking the receiving AI session to identify the snippet by its ID, propose an improvement, and update the file once the owner approves.

## 0.185.0 (2026-12-13)

- **Deploy `workhub-antigravity-mods` from the Plugins tab and `vault-setup`** (T-1721). `plugins/workhub-antigravity-mods/deploy.mjs` now installs runtime dependencies (`npm ci --omit=dev`) automatically when missing and copies the plugin into `~/.gemini/config/plugins/workhub-antigravity-mods`. The **Plugins** tab shows an **Antigravity** card with deployment status and a **Deploy / Update** button, and the `vault-setup` skill includes the deployment step for Antigravity users. The `workhub` plugin is 0.67.0 and `workhub-antigravity-mods` is 0.1.1.

## 0.184.0 (2026-12-13)

- **OpenCode now runs the Claude plugins instead of a second copy of them** (T-1694). The vault's OpenCode plugins run the `workhub` and `engineering` hook scripts as they are and register plugin skills straight from where Claude Code installed them, so the two harnesses can no longer drift apart. Which of `workhub`, `engineering`, `obsidian`, `persona` and `memory` are on follows Claude Code's `enabledPlugins`. OpenCode now also asks before a full-file write over a hand-written vault note, and before a worktree when the guard is on. Commands, agents and tools are copied when OpenCode starts, so `/sync-claude-skills`, `/sync-claude-user-plugins`, `/check-claude-plugin-sync` and the drift reminder are gone. **To finish updating a vault**, apply the template update, remove the files it lists as no longer shipped, and delete old skill copies under `.opencode/skills/` and `~/.config/opencode/skills/`. OpenCode now needs the plugins installed in Claude Code. Extended rules in subfolders of `.claude/rules-ex/` now load in Claude Code too. The `workhub` plugin is 0.66.1.

## 0.183.0 (2026-12-12)

- **You are told when `CLAUDE.local.md` grows too large** (PR #531). Every session of a vault loads that file, and agents record standing instructions in it, so it only grew, and rules for one project rode along into every other session. The `workhub` plugin now checks its size at session start: above 4 KB the agent is told to tell you and to propose moving entries to path-scoped rules, the target repository or the wiki. Under the limit it adds nothing. New vaults also get that guidance in the seeded file; an existing `CLAUDE.local.md` is never touched. The `workhub` plugin is 0.66.0.

## 0.182.0 (2026-12-12)

- **The worktree guard is now a setting, off by default** (PR #530). The guard asked the owner before every worktree creation on a task without `worktree: true`, which stalled unattended runs such as a task chain on a question nobody was there to answer. Settings → Agents has a new "Worktree guard" switch, kept in the vault's settings like the language reminder. While it is off the hook lets every call through; switch it on when you want the question back. A vault updated to this version starts with the guard off, so turn the switch on to keep the old behaviour. The `task-start` rule stands either way: never create a worktree on your own for a task that did not ask for one. The `workhub` plugin is 0.65.0.

## 0.181.0 (2026-12-10)

- **The mods Tasks pane shows tasks in execution order, and Claude can set that order** (PR #529). The pane sorted every column by task id, so a planned sequence or a dependency never showed. Open columns now follow the per-status `order` the app's board already keeps, with never-ordered tasks last by id. `task-cli reorder <id>...` puts the listed tasks at the top of their column in that order, and `task-cli move <id> --before|--after <id>` moves one task and writes only its own file when it can. Both warn when a task lands above a predecessor it depends on, and neither touches `updated`. The new `task-sequence` skill proposes an order from `depends_on`, `blocked`, `due` and `priority`, and writes it once the owner approves, so nobody drags rows one by one. The vault's `tasks.md` rule now names `reorder` / `move` as the way to change `order`; a vault picks that up on its next template update. The `workhub` plugin is 0.64.0 and `workhub-claude-mods` is 0.11.0.

## 0.180.0 (2026-12-09)

- **A task in review no longer holds the tasks that depend on it** (T-1669). A `depends_on` predecessor counted as finished only at `done`, which only the owner sets. An agent working a dependent series therefore had to stop after each task and wait for a review before starting the next. A predecessor now counts as finished at `review` or `done`. The board's waiting mark and filter, the editor's start confirmation, `task-cli start` and `task-chain` all use this rule, and so does the mods Tasks pane. When the predecessor's branch is not merged yet, `task-cli start` says so, and `task-start` cuts the new branch from that branch instead of from main. Existing vaults get the updated `CLAUDE.md` and task rules on the next template update.
- **Breaking: `task-chain --detach` is removed** (T-1669, T-1670). It only existed to get past a predecessor that was not `done` yet, and with the new rule a chain run in order never needs it. Finish any chain still running before updating: the new `finish` no longer restores detached dependencies. A chain run without `--merge` no longer stops at the first PR either. Each task branches from the unmerged one before it, and the stacked PRs are merged in chain order. The `workhub` plugin is 0.63.0 and `workhub-claude-mods` is 0.10.0.

## 0.179.0 (2026-12-08)

- **Agent memory is rebuilt around an LLM-Wiki** (B-032, T-1650–T-1656). Knowledge was scattered over 500-odd one-off decision notes, decaying episodes and Claude's own auto-memory, while every prompt pulled in loosely related past conversations. What agents know now lives in wiki pages found by grep: wider knowledge in `memory/wiki/`, a project's in its `design/` and `dev-notes/`, each page holding the current understanding, an append-only history and links. `memory/wiki/SCHEMA.md` sets the format and `memory/wiki/log.md` records changes. Only `CLAUDE.md` and `memory/identity/` are pushed into every session.
- **Breaking: the memory plugin stops injecting into sessions** (T-1652). The per-prompt "related memories" block is gone, and its session-start brief now only warns when recording has stopped. Past conversations are still recorded and searched on demand with `memory-recall`. The active-task list and the pre-compaction checkpoint (now written to `_ai/state/checkpoints/`) move to the `workhub` plugin, and new vaults turn Claude Code's auto-memory off. The `memory` plugin is 0.12.0; run `/memory-setup` once after updating.
- **Breaking: the knowledge skills become three wiki skills** (T-1653). `wiki-ingest`, `wiki-query` and `wiki-lint` replace `kb-ingest`, `kb-query`, `kb-lint`, `memory-reflect` and `memory-tidy`, which are removed without aliases, and `task-report` now writes what a task taught back to the wiki. `kb-index` stays. The `workhub` plugin is 0.62.1.
- **Existing vaults migrate from a notice** (T-1653–T-1656). A breaking-change notice walks through the template update, `vault-upgrade` migration `003` (creates `memory/wiki/` and `memory/sources/`, moves `memory/episodes/` to `archive/`), then `auto-memory-to-wiki` for each machine's auto-memory and `memory-notes-to-wiki` for folding the decision notes into pages. The fixture `demo-vault/` uses the new layout too (T-1666).

## 0.178.0 (2026-12-07)

- **Docs and Diagrams keep their pane widths across restarts** (T-1629). A split dragged to a new width came back at the default after a restart, because every tab was built at startup while hidden, and a split built with no width drops its saved layout and writes the default over it. Both tabs are now built the first time they are opened and stay built afterwards.
- **Session names come from `task-cli`**. One project showed up as `[FF15U]`, `[ff15u]` and `[ff15-reimagined-unity]` because every agent composed names by hand. `task-cli start` now prints the name, `task-cli name` gives it on request, and a hook corrects the label when one session starts another for a task. The `workhub` plugin is 0.56.0; existing vaults get the matching rule on the next template update.
- **The mods Tasks pane marks blocked tasks in the inbox too** (T-1625). A blocked task still in the inbox looked ready to pick up. Inbox rows now show the blocked mark and note like open rows. The `workhub-claude-mods` plugin is 0.9.0.

## 0.177.1 (2026-12-03)

- **The `workhub-claude-mods` Tasks pane opens on the first prompt even when session start missed the vault**. If `session.start` could not find the vault, it gave up and nothing tried again, so that session had no pane, no `/workhub-tasks` command and no periodic refresh. The setup now lives in one guarded step that session start runs first and the first prompt runs again when it is still undone, and a prompt also reopens the pane when it is missing altogether, not only when it waits undrawn. A pane closed by hand stays closed. The plugin is 0.8.1.

## 0.177.0 (2026-12-02)

- **The context gauge in `workhub-claude-mods` measures against the compaction window** (T-1573). It divided by the model's window (1M) while Claude Code compacts at `autoCompactWindow` (400k), so the bar sat at 40% when compaction was about to start. The gauge now reads the compaction window from the session's usage breakdown, caches it for a minute, and keeps the model window when no smaller one is set. The plugin is 0.7.0.
- **The mods' gauge row lists the files a session wrote** (T-1574). Finding what a session produced in the vault meant scrolling the transcript. A `Files (N)` dropdown now sits on the same row, newest first (30 at most), and picking one opens it in Obsidian. It covers Write, Edit, MultiEdit and NotebookEdit inside the vault, skips `tasks/`, `_ai/`, `.claude/` and `.workhub/`, and is rebuilt from the transcript when a session resumes. Files made through Bash are not seen. A dropdown stands in for an accordion, since a mod's Box cannot scroll vertically. The plugin is 0.8.0.

## 0.176.0 (2026-12-01)

- **Design notes keep one home per fact** (T-1560). Specs and decision memos used to sit side by side and drift into copies. The vault's project rules now say to link instead of restating, to search before creating a note, to merge an owner's memo into the master and archive the original, to let a new decision rewrite the spec section while the memo keeps only date and reason, and to report overlapping notes before rewriting them. `kb-ingest` proposes a merge instead of filing a second note into `design/`. Existing vaults get the rules on the next template update.
- **The vault's OpenCode plugins load again** (T-1374). OpenCode 1.18.35 stopped loading the old function-style plugins, so all of the template's plugins failed on the desktop app. They are ported to the `Plugin.define` form. Existing vaults get them on the next template update.
- **New vaults no longer register the serena MCP server** (T-1359). It is heavy (a Python toolchain and language servers) and rarely used. The `mcp-serena` plugin stays available as an opt-in for Claude Code, and `docs/plugins.md` explains how to wire it into OpenCode by hand. In an existing vault the untouched launcher shows up in the template update dialog as removable.

## 0.175.0 (2026-11-17)

- **Ink can copy just an area right after `Alt + C`** (T-1316). Capturing the screen and then wanting only part of it used to mean going to the app to crop. After a capture is saved the overlay now stays up in an area-select mode: one drag copies that area to the clipboard (no file is written), and `Esc` or a plain click returns to the pen. `Alt + C` also works with nothing drawn, so a bare screenshot can be saved and cropped. The existing save behaviour is unchanged.
- **The main window remembers its size, position and maximized state** (T-1275). It reopens where it was, is fitted back onto a monitor that still exists if the one it was on was removed, and is restored while hidden so it does not flicker. The state is saved before the app restarts for an update.
- **Music's media keys and system overlay are driven from the app itself** (T-1273). Previous and next on the keyboard, headset or Windows media overlay now control the Music tab's playlist, handled in Rust so they keep working when the page is in the background. The shuffle button also keeps the same outline in both states and tells them apart by icon and label only.
- **A failed update check no longer says "up to date"** (T-1315). The check used GitHub's REST API, which a shared office IP can exhaust, and every failure was shown as the latest version. The latest tag is now read from the `releases/latest` redirect, which has no rate limit, and a failure is reported in Settings with its reason. The automatic check on startup stays silent on failure and only logs it.

## 0.174.0 (2026-11-17)

- **Music has a track search across every playlist** (T-1271). `Ctrl+F`, `/` or the magnifier in the playlist tab row opens a command-palette overlay that searches the title of every track in every playlist, grouped by playlist with the match in bold. Terms are matched all-at-once, ignoring case, full-width versus half-width forms and hiragana versus katakana, so a half-remembered title is enough. `Enter` or a click switches to that playlist and plays the track, without first starting the playlist's opening track, and next/previous and shuffle then follow that playlist's own order. The shortcut only reacts while the Music tab is on screen, and `/` is left alone while typing.
- **Music's shuffle and transfer controls say what they mean** (T-1268, T-1269, T-1270). The shuffle button is filled with a shuffle icon when on and outlined with an in-order icon when off, instead of a faint background tint. Previous in shuffle now goes back to the track that actually played before, rather than a random one (the history is per playlist, capped at 100 and never saved). The import and export icons were the wrong way round, so import now points down and sits first.
- **Command lists show a pointer cursor** (T-1314). Every row of the shared command list, which backs the track search, the tab switcher and the project and branch pickers, is clickable but showed an arrow. It is now a pointer.
- **Saving a vault folder reaches every tab at once** (T-1223). Choosing the vault in the Tasks tab left Diagrams, Projects, Music and Inbox on an empty vault path until the next Settings save, because each tab kept its own copy of the config and was told to reload by a counter. The app now holds one Config store that every tab reads and every write goes through, and the counter is gone. A side effect: saving Settings without changing the vault no longer reloads the Tasks board.
- **Diagram notes no longer corrupt when a title reads like a property name** (T-1237). A flow step titled `constructor`, `toString` or `__proto__` was read as a step kind and written back as `function Object() { [native code] }`. Such titles are now plain text.
- **Mindmap and schedule refuse to write to a note that was deleted underneath them** (T-1221). A guarded save after the note vanished now fails with an error instead of writing to a path that no longer holds the note.
- **Internal: the diagram editors, the Rust backend and the task-dependency rules were consolidated** (T-1218, T-1219, T-1220, T-1221, T-1222, T-1224). All nine diagram views now load, save and undo through one Diagram session, and read and write notes through one note grammar guarded by golden round-trip tests. `tasks.rs` was split (the vault template, the file watcher and the frontmatter reader now have their own modules), mindmap, schedule and diagram share one note lifecycle, and `commands.rs` routes its blocking calls through one adapter and keeps the settings-save decisions and the docs-root rules in tested modules. Whether a task may start is stated to be decided by the backend alone. No file format or command changed.

## 0.173.0 (2026-11-11)

- **Projects have a standard home for their design: `design/`** (T-1209, T-1211). Design material used to end up wherever it was written (`dev-notes/`, `story/`, `enemies/`, `maps/`), and `dev-notes/` mixed what a project builds with how it is developed. `design/` is now an optional standard folder holding the project-wide master of what the project builds and how it behaves (an app's screens and API, a game's systems and maps, office work's flows), with `status: draft | accepted` marking designs still under discussion and `design/references/` for pasted references; `dev-notes/` is narrowed to how the project is developed. The Documents pane lists `design/`, the Projects tab scan accepts it without findings, and the layout rules, the project template, `kb-ingest` and `project-start` route design material there. The decision and its rejected alternatives are in `docs/adr/0001-project-design-folder.md`. Because `vault-template/` changed, existing vaults get the new rules on the next template update.
- **`project-docs-audit` finds scattered and misfiled project documents** (T-1210). A new skill that reads a project's README and `prd.md` to learn what kind of project it is (app, game, office work), reports numbered candidates (design material in `dev-notes/`, missing area indexes, drafts that never move, an over-long README table, duplicates, one area spread over several folders), and fixes only the ones the owner picks. It is read-only until then, and a separate skill from `kb-lint` because it asks a different question.
- **`kb-lint` catches garbled notes** (T-1214). A note rewritten through the wrong encoding (PowerShell 5.1's default ANSI) once turned unreadable and went unnoticed for eight days, because the backup commit records it as an ordinary change. `kb-lint` now runs a read-only check for invalid UTF-8, U+FFFD and implausible runs of halfwidth katakana, and points to the last good commit for each hit without ever auto-fixing.

## 0.172.2 (2026-11-11)

- **The Docs tab's folder picker shows more of long paths** (T-1187). The picker was a fixed 280px wide, so unnamed roots — which display the full path — were cut off beyond recognition. It now grows with the window up to 560px, and hovering reveals the full path, so a shared folder can be told apart at a glance.

## 0.172.1 (2026-11-07)

- **Worktree branches explain why they cannot be switched to** (T-1127). A branch checked out in a linked worktree is now marked in the graph's branch switcher and in the Repos row menu, and its checkout/delete actions are disabled with the task id that holds it. Checking out one anyway — a stale list, or the row menu — returns the worktree path instead of git's bare `already used by worktree` error.

## 0.172.0 (2026-11-04)

- **Music playlists no longer have a count limit** (T-1120). The old cap of 10 playlists is gone, so libraries of any size can be created and imported without trimming; the per-playlist 200-item YouTube limit stays as it is an IFrame constraint.

## 0.171.2 (2026-11-03)

- **Project glossaries have a formal home** (T-1043). `glossary.md` at the project root is now the documented canonical source of a project's terms, and every new project is scaffolded with one. The Projects tab scan accepts it without findings, and existing root glossaries need no move.
- **Custom opencode tools now sync into the global dirs** (T-1103). The machine-local show-image tool moved under workhub management: a single source in `plugins/workhub/opencode-tools/`, distributed by the user-scope sync into the global `tools/` and `lib/` folders.

## 0.171.1 (2026-11-03)

- **Mermaid diagrams in the Docs tab now follow the color theme** (T-1099). The renderer was pinned to the `dark` theme left over from the dark-only era, so light mode drew light text on a light surface. Diagrams now initialize with `dark` or `default` from the resolved theme and re-render when it flips.

## 0.171.0 (2026-10-30)

- **Diagram files now render as diagrams in the Docs tab** (T-1000, stacked on T-0998). A Markdown file whose frontmatter `type` names a diagram kind opens in the same editor view the Projects Backlog and Documents panes embed — frozen read-only with the side panel closed and no prompt-copy button, so the tab stays read-only and every other file reads exactly as before. The "AI edit running" hint stays hidden, since no agent holds the file.

## 0.170.0 (2026-10-30)

- **The Diagrams tab no longer edits with AI in the app** (T-0998). The ✨ edit button, the ⚙ agent settings and the side panel are gone: editing moved to the terminal / desktop session (Claude Code, OpenCode). Every editor toolbar — in the Diagrams tab and in the projects Backlog (and Documents) panes alike — carries the 📋 button at its right end, copying the `diagram-edit` prompt for pasting there. On-screen edits are saved before the copy, so the prompt is one click away wherever a diagram is shown. The backend runner and the `diagram-edit` skill stay as they are.

## 0.169.0 (2026-10-30)

- **Denser headers and toolbars in the Projects tab** (T-1006, stacked on T-1005). The sub-header drops to `py-1`, the content starts at `pt-2`, and every diagram toolbar row (all nine kinds, shared with the Diagrams tab) with its buttons and pickers steps down from `h-7` to `h-6`. The image/document file headers follow. Roughly 20px of vertical space returns to the main area.

## 0.168.0 (2026-10-30)

- **Diagram notes in the Projects tab read in a single row** (T-1005, stacked on T-0999). The per-file header is gone for diagrams: each of the nine editor toolbars now carries the note title with "Open in Diagrams tab" and "Open in Obsidian" at its head, so the pane gains a full row of vertical space. The back-to-list arrow is gone from every file reader (image, diagram, document in both Backlog and Documents) — the adjacent list selects instead. Switching Overview / Documents / Backlog no longer resets the open item: visited panes stay mounted and are only hidden, and still remount on a project switch.

## 0.167.0 (2026-10-30)

- **The Projects tab's picker and pane switcher now share one row** (T-0999, stacked on T-0997). The project combobox and the Overview / Documents / Backlog tabs sit in the unified top row with the Status filter and pane Refresh, and the sub-header below keeps only the project name, status, update time and icon-only buttons (list controls plus README / Tasks / Diagrams / Repo / Archive, each with a tooltip). The backlog pane gains a full row of vertical space; every navigation stays reachable.

## 0.166.0 (2026-10-30)

- **The Projects tab's project selection moved into the top toolbar** (T-0997). The left project list is gone: its place in the toolbar now holds a button that opens the full list (pins, drag-reorder, archived section, orphan report) as a dialog, and the Search box is a combobox that lists every project for a typed filter to cut through. The last selected project is remembered per machine and restored on the next launch; typing in either picker no longer switches the detail pane, and a vault switch still starts from the first project instead of inheriting the old vault's selection.

## 0.165.3 (2026-10-26)

- **Expanding or collapsing a folder in the Docs tree no longer scrolls the view to the open document** (T-0946). A folder row toggles without moving the keyboard cursor, so the cursor stayed on the open file, and the effect that keeps the cursor in view also reran whenever the rows changed, pulling the view back to that file on every expand or collapse. That made it awkward to open a folder and pick a file inside it. The tree and the file-list pane now scroll once per cursor move, and wait for a row that has not rendered yet, so a shortcut that opens the tree down to a file still lands on it.

## 0.165.2 (2026-10-24)

- **Archive all Done no longer stops after the first task** (T-0917). When Windows refused to rewrite `_ai/index/tasks.json` (another process held it memory-mapped, os error 1224), the update that had already moved the task file still reported failure, and the bulk archive, which updates tasks one by one, aborted after the first. The index is derived data, so a failed rewrite is now logged to the diagnostic log and the update carries on; creating a task behaves the same way.

## 0.165.1 (2026-10-22)

- **Opening a mindmap no longer writes the previously open note's model into it** (T-0858). Switching to another mindmap in the embedded diagram editor could leave the editor holding the old note's model, and an edit or a queued save then overwrote the newly opened note with the old content. The editor is now keyed by the note's path so a switch remounts it, and the mindmap view refuses edits and saves until the current path has been read, dropping any save still queued for the previous note.

## 0.165.0 (2026-10-15)

- **Copied agent prompts are now written in the Language setting** (T-0821). Only the `## Plan` / `## Results` clause followed Settings → Agents → Language; the rest of the instructions stayed English, and pasting them into Claude Code could make it answer in English too. The task prompt, tidy prompt, Claude Desktop chat prompt, diagram-edit prompt and the Projects tab prompts now each have a Japanese text for `ja` and fall back to English for any other value. Skill names, `## Plan`, commands and paths stay untranslated, and the Japanese clause keeps the scope limit that code, commit messages and repository documents are not affected.

- **The schedule calendar's day-cell height can be adjusted** (T-0822). A toolbar popover in calendar mode (S / M / L presets, a slider and a reset) adds 0 to 240px to each surface's own minimum cell height, so the screen grid, the HTML export and the image copy all grow by the same amount and the default of 0 leaves them as before. A taller calendar reads better on screen, and an exported or copied tall one leaves room to write on afterwards. The setting is remembered per machine; the note format is untouched.

- **Alt+Left / Alt+Right now move a mindmap node across the root and follow the side it is drawn on** (T-0820). A branch of the root could not be moved from the right column to the left from the keyboard, because outdent is refused for it. Alt+Left on a right-hand branch now sends it to the left and Alt+Right on a left-hand branch to the right, with its subtree and list position intact. For other nodes the arrow pointing away from the root indents and the one pointing back outdents, so indent stays reachable on the left-hand side; the node menu hints mirror as well.

## 0.164.0 (2026-10-14)

- **A mindmap node's title can now be broken across lines** (T-0815). A long title stretched its box sideways, and the automatic wrap at the maximum box width could not be steered, so it cut a phrase wherever the width ran out. Press Shift+Enter while renaming a node (or Enter in the side panel's title field) to choose where a line ends. The note stores the break as `<br>`, so the node stays one line in the file and still reads as a break in Obsidian; `<br/>` and `<br />` are read too. Before, only a title's first line was written back, so a stray newline was silently dropped. The help screen and the vault-template mindmap rule describe the format; existing vaults pick up the rule on the next template update.

- **The Diagrams tab's left sidebar can be resized by dragging** (T-0814). The width is clamped to 140–560px, remembered, and a double-click on the handle restores the 224px default; it is built on the same resizable panel group the Docs and Projects tabs use.

- **The Projects tab's Refresh button and Backlog status filter now sit in the Overview / Documents / Backlog tab row**, and the duplicate DOCUMENTS / BACKLOG heading rows are gone, so the pane body gets the vertical space.

## 0.163.6 (2026-10-13)

- **Open Explorer is now a button on each Repos row** (T-0797). It used to be reachable only from the row's ⋯ menu, a detour for one of the most frequent things to do with a repository. The row now reads Terminal, Explorer, Graph, Code, ⋯, so the two "open this folder outside the app" actions sit next to each other and the existing buttons keep their places. The menu entry stays, as Terminal's does.

## 0.163.5 (2026-10-13)

- **The Diagrams tab no longer jumps back to the note opened from the Backlog pane.** After "Open in Diagrams tab" selected a note, picking another one and editing it (collapsing a mindmap node, any write-back) made the tab snap back to the first note: the write reloaded the listing, and the effect that applies the Backlog's focus request re-ran on every reload instead of once. A focus request is now applied once per request, so the selection stays where the owner put it.

## 0.163.4 (2026-10-11)

- **The Backlog header's Status filter is the same height as Refresh** (T-0751). The T-0749 pass shortened the header controls, but the filter's `h-6` class lost to the select component's taller default on specificity, so the dropdown alone stayed 36px tall and pushed the row down. The filter now pins the small size at the same specificity, so the whole row sits at 24px and matches the Documents pane again.

## 0.163.3 (2026-10-11)

- **The Projects tab's Backlog and Documents panes now list and preview image files**. A backlog item folder holding screenshots (e.g. `shot-*.png` next to the entry note) showed only its Markdown before; images were filtered out of the file list. Both panes now list png/jpg/gif/webp/bmp/svg/avif files and render the selected one on the pan/zoom canvas the Docs tab uses for figures, through the existing `docs_read_asset` command — no new backend commands. Anything else the preview cannot render (spreadsheets, PDFs) still opens in the OS default app.

- **The Backlog and Documents pane headers take less vertical room** (T-0749). The header row above the item list kept full-height controls with a wide gap below it, wasting the pane's height. The controls are one step shorter and the gap tighter, so the freed room goes to the list and preview; both panes match, and Overview (which has no such header) looks the same.

## 0.163.2 (2026-10-11)

- **Project slugs and folder names may be Japanese** (T-0748). The owner decision already allowed Japanese slugs (and the app's validation accepts them), but the vault-template docs still mandated English kebab-case, so agents kept following the stale rule. The vault `CLAUDE.md`, the project-layout rule, the project README template and the bottlenecks README now say kebab-case in any script, with the prohibitions the app enforces (no path separators, no leading `_` / `.`, no leading `NNNN-`); the fixed zone names stay lowercase ASCII. Existing vaults pick it up on the next template update.

## 0.163.1 (2026-10-11)

- **Task outputs of any kind now go in the backlog item folder, not in the project's `attachments/`** (T-0745). The project rules said `attachments/` held "images and binaries for this project", while the rule that non-Markdown output sits in the item folder only loaded under `backlog/`, so a task's first image landed in `attachments/`. `attachments/` is now described as project-wide, manually pasted material only; the project layout rule, the backlog rule, the vault `CLAUDE.md`, the project README template and the `task-report` skill all say that an image, HTML or binary a task produced goes flat in `backlog/B-NNN-*/` as `NNN-T-XXXX-<name>.<ext>` and is linked from `## Results`. Existing misplaced files are not moved.

## 0.163.0 (2026-10-11)

- **Schedule and Mindmap now live in one Diagrams tab, together with the new diagram kinds**. The tab lists every diagram note of a project (or of all projects), found by its `type`, with a filter by kind and one place to create, rename and delete. Top-level tabs can also be hidden and reordered, and Ctrl+K switches between them. One `diagram-edit` skill and one runner now handle AI editing for every kind, so a new kind needs no new skill (T-0701).
- **Six new diagram kinds can be drawn and edited** (T-0682, T-0683, T-0692, T-0697 to T-0712). A 2x2 matrix places items on two axes, with the end labels centred, the quadrant names as a faint watermark and an optional note per quadrant. A business flow puts steps in swimlanes. A PFD joins processes and deliverables (a node can switch between the two, and any two nodes may be joined). A program flow chart (algorithm) lays out start/end, decision, input/output, sub-process and document nodes top to bottom. An IFDAM diagram draws one feature as screens, triggers, processes, data stores and messages. A use case diagram shows the system, the people around it and the external services. An architecture diagram puts blocks in frames, with people, databases and cloud services as their own shapes. Each has a note format the AI can edit, and the rules are in `.claude/rules/diagrams.md`.
- **Diagram arrows can leave and enter through a chosen side** (T-0712, T-0718, T-0719). On the architecture, PFD, program flow, IFDAM and business flow diagrams an arrow end can be pinned to a side of a box and a position along it (`C-004:E@0.5`); drag an end to a port spot to pin it. A leftward arrow that is blocked now loops over the boxes instead of cutting through them, and drop targets show their ports while an end is dragged (T-0717).
- **Diagram editing is easier on every kind** (T-0686, T-0688, T-0691, T-0711, T-0716). Nodes can be copied, duplicated and pasted, from the keyboard and from a right-click menu. Several nodes can be selected at once (Shift-click or a marquee) and moved together, on all seven node-and-arrow kinds. The left and right side panels can be hidden per kind, with the toggles as sidebar icons in the Diagrams strip. Frames on the architecture diagram can be dragged as a whole, and an empty frame keeps its own position (T-0734).
- **A diagram can be copied to Miro as editable shapes** (T-0720 to T-0725, T-0732 to T-0735). The "Copy for Miro" button puts the diagram on the clipboard so Ctrl+V on a Miro board pastes shapes, text and connectors bound to their boxes, for every kind except Schedule. Right-click a node to copy just the selection. Business-flow lanes and architecture frames paste as background rectangles with a separate name label, not Miro frames, so the members stay freely movable; a document node pastes as Miro's own flowchart document shape. Pasting has not been tried on a real board yet.
- **A diagram can be copied as a PNG image** (T-0725). "Copy image" puts the same drawing the PNG export writes on the clipboard, for every kind including Schedule, which this is the main share form of.
- **The Projects tab shows what a project has produced** (T-0713 to T-0715, T-0726, T-0736 to T-0738, T-0743, T-0744). The detail pane has Overview, Documents and Backlog tabs under a fixed header, and only the body scrolls. Documents reads the project's notes and Backlog reads each item's notes, HTML and diagrams; `[[wikilinks]]` open in place, and a diagram note opens in the real editor for its kind. The Description now shows the whole first README paragraph (the cap is 1000 characters, up from one line of 180) and grows with its text. The project list can be hidden with a toggle, and its width and the Backlog and Documents list widths are draggable and remembered across restarts.
- **A task records when it was set to done** (T-0727). Moving a task to `done` writes a `completed` date and time (`YYYY-MM-DD HH:MM`, local time) into its frontmatter, (empty while the task is not done), so reports can tell when work finished rather than when it was last edited.
- **Smaller diagram fixes**. The cloud shape has a scalloped outline with rounded lobes, and port spots also show on the drag anchor.

## 0.162.1 (2026-10-09)

- **A mindmap node's attribute chips no longer sit on its bottom border** (T-0666). The chip band ended exactly at the bottom edge of the box, so the last row of chips touched the border line. The band now leaves a 4px gap below it, taken from the gap above it, so the node is exactly as tall as before and the map does not grow; the space between the title and the chips shrinks a little in return.

## 0.162.0 (2026-10-08)

- **The app can be switched between light, dark and system color themes** (T-0661). Every window used to be hard-wired to dark, even though the stylesheet already carried a light palette. Settings → General now has a Theme choice: Light, Dark, or Follow system, which flips live when the OS does. The choice is kept per machine (it is not part of the vault), applies at once in every open window, and is painted before the first frame, so starting in Light no longer flashes dark; the native title bar follows too. Dark stays the default, so nothing changes until you pick another. The text colors that only read well on a dark background got darker light-mode partners. The embedded terminal stays dark, and the voice indicator and the ink overlay always stay dark because they float over other apps. Walking each tab in Light for colors that are still dark-only is left for real use.
- **A task's context menu can open its backlog item in Obsidian** (T-0660). Right-clicking a task card on the board or in the list now offers "Open backlog item in Obsidian" for any status. Obsidian's URI cannot open a folder, so the item's entry note is opened (the deliverable notes are linked from it); an item without an entry note falls back to its folder in Explorer. The entry is disabled when the task has no project or backlog item, and a failure shows in the status bar.
- **The `thinking` plugin (0.3.0) gains `tree-review`**. It checks an existing logic tree for flaws and groups the leaf causes into a few major issues, the review step that pairs with building a tree.

## 0.161.0 (2026-10-07)

- **A Mindmap can show each node's id on the map** (T-0658). When you direct an edit by id ("move N-005 under N-004"), the map used to draw only titles, so matching the AI's ids to the nodes on screen was done by eye. The new `#` toolbar button draws every node's id in a small band above its title; the setting is stored in the note (`node_ids: show` in its frontmatter, absent by default, so existing maps look the same) and is drawn in the image and HTML exports as well. The node panel gets a copy button next to the selected node's id. The mermaid copy still leaves ids out, because mermaid cannot carry them. The `mindmaps.md` rule in the vault template documents the new key, so existing vaults pick it up on the next template update.

## 0.160.0 (2026-10-07)

- **The Mindmap and Schedule AI panels can copy their edit prompt for a chat session** (T-0657). Next to Run there is now a copy button that puts the `mindmap-edit` / `schedule-edit` prompt on the clipboard, with the note's path and whatever instruction you have typed (or a request to wait for instructions when the box is empty), so you can keep directing an edit from Claude Desktop the way a task's Copy prompt lets you. Unsaved changes on screen are saved first so the agent reads the current file. Unlike a headless run there is no lock and no undo for an edit made this way, because the app cannot see the chat session.

## 0.159.2 (2026-10-06)

- **Rule matching in the `workhub` plugin (0.49.5) and the OpenCode plugins handles zero-depth globs and rule subfolders** (T-0648). A `paths:` pattern such as `**/WebRole/**` used to need at least one leading directory, so it missed `WebRole/a.vb`, and `src/**/*.ts` missed `src/a.ts`; a `**` followed by a slash now also matches no directory at all. Rules kept in a subfolder such as `.claude/rules/workerrole/policy.md` were ignored because only the top level of `.claude/rules` was read, although Claude Code reads the subfolders; both the target repository's rules and the vault's `rules-ex` are now read recursively. The Claude Code `rules-ex` hook shares the one glob converter instead of keeping its own copy, and the OpenCode copy in the vault template got the same two fixes.

## 0.159.1 (2026-10-06)

- **The By project board no longer scrolls sideways** (T-0646). The project name used to sit in a fixed column beside each row, which together with the five status columns was wider than a narrow window and forced a horizontal scrollbar. The name is now a band above each row, so the five status columns share the full width as they do on the ungrouped board, and the band spans the row instead of being a short box. A folded row shows its per-status counts in the same band, and the status headers stay in view while rows scroll. The band is a shade darker with a blue edge so the project rows read as separate groups.

## 0.159.0 (2026-10-06)

- **The Tasks board can be split into one row per project** (T-0646). A "By project" toggle in the Tasks toolbar turns the five status columns into a grid with a row for each project, in project-folder order and with "no project" last, so the state of each project reads at a glance instead of being mixed into shared columns. Each row header shows its task count and how many are in progress, and folds into a one-line summary of counts per status. Dropping a card into another project's row asks for confirmation, then moves the task to that project and clears its backlog item, which belonged to the old project. The toggle and the folded rows are remembered; with it off the board is unchanged.
- **Project aliases can be written in any script** (T-0645). An alias is now one or more letters, digits or hyphens in any language with no length limit, so a Japanese alias works. Whitespace and symbols that a session name, a Windows file name or a plain YAML value cannot carry are still rejected, and uniqueness is compared case-insensitively, so `Sbr` and `sbr` collide.

## 0.158.0 (2026-10-05)

- **Tasks can be searched by text** (T-0641). The Tasks toolbar has a search box that matches the id, title, project, backlog id and tags, with several words all required. A non-empty search also looks through archived tasks, since the task you cannot place is often an old one; the archive paging from T-0640 still applies, so a broad search stays light. Task bodies are not searched because the board does not load them. The existing Obsidian button on each row opens by file path, so it works on archived rows too.
- **The Tasks toolbar is more compact** (T-0641). The assignee, tag, dependency and blocked filters moved into one Filters popover that shows how many are active and can reset them, Refresh is icon-only, and Init vault moved into a "more" menu. The search box stays narrow until focused. Together they keep the toolbar from overflowing now that search is there.
- **Showing archived tasks no longer draws hundreds of rows at once** (T-0640). Archived tasks appear newest first, 50 at a time, with "show more" and "show all" in the footer, so turning on Archived stays responsive with a long history.

## 0.157.0 (2026-10-05)

- **Tasks can be filtered to those with no project** (T-0639). The project dropdown in the Tasks toolbar gains a "No project set" entry right below "All projects", so tasks whose `project:` is empty can be listed on their own.
- **`workhub` plugin 0.49.4: session renaming and project aliases work from the skills.** On Claude Desktop `set_session_title` is a deferred tool, so `task-start` and `project-start` never renamed a session started from the launch button; they now load it through `ToolSearch` first. `task-orchestrate` and `project-start` resolve a project alias such as `sbr` to its slug before calling `task-cli --project`, which matches the slug exactly and returned nothing for an alias. `task-handoff` no longer conflates a chip's worktree with `worktree: true` when recommending a start mode, and `task-orchestrate` drops the WIP cap and the code-block format from its proposal.

## 0.156.0 (2026-10-03)

- **OpenCode sessions can run `task-cli` and `comms-cli`** (T-0570). The workhub skills call
  `${CLAUDE_PLUGIN_ROOT}/scripts/task-cli.mjs`, but the skill sync copies only the skill
  folder and OpenCode never sets that variable, so every task skill fell back to editing
  task files by hand. The vault template now ships `plugin-root-env-plugin.ts`, which sets
  `CLAUDE_PLUGIN_ROOT` for OpenCode shell commands to the installed `workhub` plugin (no
  second copy of the scripts to go stale; `WORKHUB_PLUGIN_ROOT` overrides, and a value
  already set wins). It takes effect through the template update. Only `workhub` is
  covered; the other harness plugins' skills that reference the variable are unchanged.
- **A `task-orchestrate` skill for triaging many tasks** (`workhub` plugin 0.49.0). Given a
  batch of tasks within or across projects, it advises on order, parallelism and worktree
  use, then dispatches the ones the owner approves through `task-handoff` or `task-chain`,
  both of which now point to it.

## 0.155.0 (2026-10-03)

- **Projects can have a short alias** (T-0561, T-0562, T-0566). A long slug such as
  `spiritual-blade-remake` filled the session list and hid what the session was for.
  A project's README now takes an optional `alias` (2 to 8 lowercase letters, digits
  or hyphens, unique across projects), and the herdr workspace label uses it in place
  of the slug. Without an alias the slug is used as before, and `project:` keys on
  tasks stay the slug. The Projects tab has an Alias field under Name and Description
  that checks the format and uniqueness and clears the alias when emptied, and the
  layout findings report a malformed or shared alias.
- **Sessions with no task are named too** (T-0561). A session on a known project is
  `[alias] title`; with no project nothing is added. The `task-start`, `task-handoff`
  and `project-start` skills (`workhub` plugin) and the vault template's session-name
  rules describe it, so it takes effect through the plugin and template updates.

## 0.154.1 (2026-10-03)

- **The shared-space survey prompt works again.** 0.154.0 shipped a syntax slip in the
  prompt the Projects tab builds for survey mode, so it threw instead of producing
  text, and CI on `main` went red. 0.154.0 should not be used; this release carries
  everything it listed.

## 0.154.0 (2026-10-03)

- **Task sessions are named `[project] task-id title`** (T-0541). The herdr workspace
  label, the `task-handoff` chip title and `task-start` all use one form now, so the
  session list reads at a glance. Brackets rather than `|`, `:` or `/`, which are
  special in shells and Windows paths; herdr label sanitizing lets them through.
- **Waiting and ready tasks can be filtered on the board**, and launching an agent
  from the task editor window asks for confirmation when the task still has open
  predecessors, as the board already did. Hand-written dependency cycles are covered
  by tests.
- **OpenCode no longer asks before every worktree under the Worktree root.** The
  vault's `opencode.json` made `git worktree add` an `ask`, which interrupted OpenCode
  Desktop sessions started from a pasted task prompt. Syncing the permissions now also
  allows that command and directory under the configured root; a worktree anywhere
  else still asks.
- **New `task-chain` skill** (`workhub` plugin) runs an ordered list of tasks in one
  session, one subagent per task, with the owner's choices recorded up front. Skills
  only, so it takes effect through the plugin update.
- **`natural-japanese` is rebuilt around meaning-preserving rewrites** (`writing`
  plugin 0.2.1). It now separates rewriting existing text from writing new text, folds
  in the yomiyasu vocabulary catalogue, and ships Node `lint.mjs` / `diff.mjs` (no
  Python, no score). The 0.2.1 fix removes a shebang that failed the whole test suite
  on a CRLF checkout.
- **`writing-great-skills` and `grilling` are removed from `claude-tooling`**, since
  the `mattpocock-skills` plugin carries both; `teach-back` in `thinking` gains an
  armor mode for report-style material that rests on causal claims.
- **The vault template's `CLAUDE.md` shrinks from 859 to about 220 lines** (T-0542).
  It loads in every session of every vault, and most of it was format reference
  that only some work needs. The schedule, mindmap, shared-space, backlog and task
  formats, and the project layout, now live in path-scoped rules
  (`.claude/rules/schedules.md`, `mindmaps.md`, `shared-space.md`, `backlog.md`,
  `tasks.md`, `projects.md`) that load only when you touch matching files, and the
  worktree and knowledge-capture recipes point to the skills that own them. The
  `schedule-edit`, `mindmap-edit` and `shared-space` skills name the rule as the
  source of truth. After a template update an existing vault gets the shorter
  file plus the new rules; nothing needs migrating.
- **CI fails when the template's `CLAUDE.md` passes 250 lines**
  (`scripts/check-claude-md-budget.mjs`), with a rule in
  `.claude/rules/vault-template-claude-md.md` saying where new material goes.

## 0.153.1 (2026-10-01)

- **The recurring-rules dialog no longer reloads itself in a loop** (#320). Opening it
  re-read the config over and over until it was closed, and the empty state
  flickered. `useT()` handed out a new `t` on every render and the dialog's load
  effect depends on it; `t` now stays the same until the language changes, which
  also stops the task editor from recomputing its backlog labels on every render.

## 0.153.0 (2026-10-01)

- **The app no longer flashes at 100% before settling on the saved zoom**
  (T-0491). The main window used to open, show at 100% for a moment, and only
  then jump to the zoom you had saved. It is now created hidden and revealed
  once the saved zoom is applied, with a 5-second fallback so a frontend that
  never answers cannot leave it invisible.
- **The Tasks project filter stops listing projects only archived tasks use**. A stale `project:` value on a long-archived task
  stayed in the dropdown forever. Unregistered values now come from archived tasks only while
  archived tasks are shown, and the value you have selected is always kept so
  the active filter never disappears from its own list.
- **The OpenCode sync no longer reads a skill's scratch files as a hand edit**
  (T-0469). `create-pull-request` writes drafts under its own `.tmp/`, and after
  one use the diagnostic reported the skill as locally edited although its
  `SKILL.md` was identical to upstream. The drift hash now skips what the skill
  itself declares as generated in its `.gitignore`, plus `.git` and
  `node_modules`; a pattern it does not understand behaves as before.

- **Tasks can depend on other tasks** (T-0490). A task lists the tasks that must
  be done before it can start in a new `depends_on` frontmatter key, set from
  the task editor's Optional section (a searchable picker that leaves out
  anything that would close a loop). While any of them is not `done`, the card
  or row shows a "waiting on T-0012" badge with the predecessors in its tooltip.
  Nothing is stored about the waiting itself: it is worked out from the
  predecessors' status each time, so it clears on its own once they are done —
  and it is separate from `blocked`, the flag you set by hand for a wait on
  someone outside. Dragging a waiting task into Doing, or launching an agent on
  it, asks first ("Start anyway"); the backend refuses the launch without that
  confirmation. A loop is refused when it is saved. `task-cli` gains
  `--depends-on` on `create` and `update`, a `waiting-on` column in `list`, and
  refuses `start` (and `update --status doing`) for a waiting task unless the
  owner allows `--force`. `CLAUDE.md` in the vault template documents the key
  and tells agents never to start a waiting task; it takes effect in an existing
  vault through a template update. Needs `workhub` 0.47.0.

## 0.152.1 (2026-09-30)

- **`task-report` reviews the project's `roadmap.md`** (T-0461). Reporting a
  task already updated the backlog item's Status and the README, but never the
  roadmap, so a project could sit at `planned` with its milestones long done —
  as happened with the Spiritual Blade remake, where M1 to M4 were finished and
  the table still said otherwise. Step 3 now asks the agent to update the
  matching milestone row when the task completed or reshaped one, and to do
  nothing when the project has no roadmap or the task maps to no milestone.
  Skills only, so it takes effect through the plugin update. Needs `workhub`
  0.46.1.

## 0.152.0 (2026-09-30)

- **The decision policy is capped by its entry count across every section,
  and each entry carries an id** (T-0458). `memory/identity/decision-policy.md`
  is read in full on every question an agent puts to you, so it needs a limit —
  but the old one, 120 lines derived from "12 promoted rules plus a filled
  Preferences", broke first because Preferences had no cap of its own, and a
  quota per section decided where an entry lived by which box had room rather
  than by what it was. The limit is now one number: 50 entries, 3 lines each,
  across all sections (provisional — nothing measured it, so it is revisited
  against real usage). Entries open with a `P-NN` id, and `memory-doctor` and
  `/kb-lint` report an entry with no id, a duplicate, or one over three lines.
  Agents cite the id when a recommendation stands on an entry, so the new
  `node cli.mjs axes` can list the entries nobody has cited in 90 days;
  `memory-tidy` puts each to you as keep, localize or demote — a candidate, not
  a verdict. The template policy ships with ids and states the test an entry has
  to pass (an axis rather than a case, no overlap, not already enforced
  elsewhere). The policy in an existing vault is seeded once and never
  overwritten by a template sync, so add the ids and `axes_since: <date>`
  yourself when you want the counting to start. Needs `memory` 0.10.0 and
  `workhub` 0.46.0.
- **Agents branch as `<type>/<task-id>-<slug>` by default** (T-0457). Without a
  repository convention of its own, the branch name an agent picks used to vary
  from session to session. `engineering`'s `create-feature-branch` and the
  `task-start` skill now agree on one shape — for example
  `feature/t-0456-battle-core` — and rank the sources: the repository's own
  convention first, then the vault's `task/T-NNNN` for worktree mode, then this
  default. Skills only, so it takes effect through the plugin update.

## 0.151.3 (2026-09-29)

- **The vault template tells agents to hand follow-up tasks to a fresh
  session** (T-0455). The Working agreement in the template `CLAUDE.md` gains a
  short *Follow-up tasks* paragraph: a task filed mid-session runs in its own
  session by default, and in Claude Desktop the handoff is a chip started
  locally, because a chip worktree copies the vault rather than the target
  repository. The criteria live in the new `task-handoff` skill of the
  `workhub` plugin (0.45.0), so the vault only carries the pointer. Apply the
  template update to pick it up.

## 0.151.2 (2026-09-29)

- **New vaults no longer switch on role-based delegation** (T-0451). The
  `.claude/project-context.json` the app creates, and the one the vault
  template seeds, carried `"roleBasedDelegation": true`, which made the
  `engineering` plugin inject criteria for delegating work to its
  `code-explore`, `implementer` and `heavy-implementer` sub-agents at the start
  of every session. That hook and those three agents are gone from
  `engineering` 0.30.0 — the criteria pushed every session towards delegating
  against Claude Code's own default, and a delegated implementation re-reads
  context the main session already holds — so the key is no longer written.
  An existing vault that still has it is left alone; the key is ignored.

## 0.151.1 (2026-09-29)

- **Vault template updates no longer report a conflict for a file that only
  differs in line endings** (T-0448). Template sync compared each vault file
  with the bundled template byte for byte, so a copy holding the same text
  with LF instead of CRLF (or the reverse) counted as a hand edit. That hit
  new and renamed projects hardest: their `backlog/_backlog.base` has no
  recorded baseline yet, so it surfaced in the update dialog as a conflict
  with nothing to resolve. Line endings are now ignored everywhere template
  sync compares or records content, including the dialog's "Show diff".
  Existing template manifests keep working unchanged, and a file you really
  edited is still reported as a conflict.

## 0.151.0 (2026-09-27)

- **Music playlists can be exchanged with other tools** (T-0435). Export used
  a workhub-only marker, so a file written by another tool with the same
  playlist structure was rejected as "Not a workhub playlist export." Export
  now writes the generic `youtube-playlist` format, and import accepts both it
  and the old `workhub-music-playlist` marker, so every file exported by an
  earlier version still loads. The import error messages no longer assume the
  file came from workhub.

## 0.150.0 (2026-09-27)

- **The Repos tab's commit graph no longer stalls on a repo with many
  branches** (T-0408). `git log --all` walked every ref's full history before
  showing a single commit, so a repo with hundreds or thousands of branches
  never finished loading. The graph now defaults to HEAD, the repo's default
  branch, and their upstreams — a toolbar branch picker lets you add more or
  switch back to "Show all branches", and the choice is saved per repo. A
  load stuck past 5 seconds now shows an inline notice with **Cancel** and
  **Choose branches**, and switching repos or closing the graph cancels
  whatever load was still running. The graph also writes a `commit-graph` in
  the background the first time a repo needs one (or after a slow load), which
  speeds up every future `git log` on that repo. A row's lane graphic is
  capped at 12 columns and its ref badges at 3 (with a `+N` for the rest), so
  a heavily-branched commit no longer forces the row list into a horizontal
  scrollbar.

## 0.149.0 (2026-09-27)

- **The app can be shown in Japanese** (T-0409, T-0423, T-0428). workhub was
  English-only. **Settings → General → Display language** now switches the
  whole UI between English and Japanese — every tab, the task editor,
  quick capture, the pop-out windows and their titles, and the Help guide.
  The setting is kept in the vault, like the agents' reply language, and
  defaults to English, so nothing changes until you switch. Frontmatter
  values, the Description/Plan/Results headings and agent prompts stay in
  English, because the vault and the agents read them. The Schedule tab's
  separate calendar language is folded into this setting; an existing choice
  carries over. The Help guide now also shows its Inbox section, which was
  never displayed, lists "Sending a task to Claude Desktop" in its contents
  row, and **Copy all** copies every section instead of about half.
- **Filing a task from an agent no longer doubles its Description heading**
  (T-0426). `task-cli create --body-file` put the file under its own
  `## Description` heading, so a file written with that heading came out with
  two. A leading heading is now dropped, and a file that also carries
  `## Plan` or `## Results` is refused, since a new task starts with both
  empty. The task-list and task-report skills now say the file holds the
  Description's text only.

## 0.148.0 (2026-09-25)

- **Several files' paths can be copied at once in the Docs tab** (T-0400).
  Copying paths meant one right-click per file, which is slow when handing a
  batch of files to an agent or a chat. **Ctrl**+click now picks files one by
  one and **Shift**+click picks a run, in both the tree and the file list,
  without opening them. Right-clicking a picked file offers **Copy N paths**,
  which puts the Windows paths on the clipboard, one per line. A plain click,
  **Esc**, or changing the root, folder or layout drops the pick.
- **The Alt double-press drawing layer recovers on its own** (T-0399).
  The overlay that shows the strokes could stop working while keys still
  arrived: **Ctrl** double-press worked, **Alt** double-press did nothing, and
  neither Restart listener nor anything short of restarting the app brought it
  back. The overlay's page now answers each activation. If it stays silent,
  workhub replaces the overlay once **Alt** is released, so the next double
  press works again. Restart listener now replaces the overlay as well, and
  the diagnostic log records each activation, any missing answer and each
  rebuild.

## 0.147.0 (2026-09-19)

- **Switching a plugin on installs it straight away** (T-0397). The Plugins
  tab's switch only edited `enabledPlugins`, so a plugin that was not on
  disk stayed "Installs next launch" and its skills could not be listed
  until Claude Code had been restarted. Switching on a plugin that is
  installed nowhere now runs `claude plugin install` at the same scope the
  switch writes to, and its contents are readable the moment it finishes.
  A plugin that was switched on some other way and is still waiting gets an
  **Install** button. A Claude Code session that is already running still
  needs `/reload-plugins` or a restart to use it.
- **The Schedule and Mindmap project pickers show project numbers**
  (T-0398). They listed bare slugs in alphabetical order, unlike every other
  project picker in the app. They now show `NNNN slug` in folder order, the
  way the task editor does, so a project is found in the same place
  wherever you pick it.

## 0.146.0 (2026-09-19)

- **A page that loaded half-way can be reloaded where it is** (T-0393). When
  an HTML file's stylesheet timed out on a streamed share, the Docs preview
  showed the page unstyled with no error, and clicking the same file did
  nothing, so the only way back was to open another file and return.
  Picking the open document again now re-reads it, stylesheets and images
  included. The HTML preview also says how many stylesheets and images it
  could not read, with a Retry button, so a broken page no longer passes for
  one that was written plain.
- **Dot-folders can be shown in the Docs tab** (T-0394). Folders such as
  `.backup` were always hidden, so what a team kept in one could not be
  browsed at all. A new switch in the Docs settings lists dot-folders and
  dot-files. It is off by default and saved with the vault, and
  `desktop.ini` stays hidden either way.
- **A pasted path opens even when the share is laid out differently**
  (T-0395). The tab joined the pasted path's tail onto each root, so a file
  whose folders differ midway (`docs/a.md` for the sender, `2026/docs/a.md`
  here) was reported as matching nothing even though it was there. When
  nothing cheaper finds it, the tab now searches the roots for the name,
  starting with the root on screen. Of the files with that name, it keeps
  the ones sharing the most folders with the pasted path: one opens
  directly, and several are offered to pick from. The search stops at
  20,000 entries or 12 seconds, and dot-folders follow the new setting.
  Files outside the registered roots still cannot be opened.
- **New `thinking` plugin** with `teach-back` and `ladder`, two skills that
  ask questions instead of answering them. `teach-back` quizzes you on a
  document until you can explain it. `ladder` structures a problem one
  agreed level at a time. The plugin is optional and user-scope.
- **The engineering plugin gains `system-design`.** It interviews you until
  a design is settled, then writes the proposal, the per-capability specs,
  the design decisions and the Mermaid diagrams into a folder you choose.
  It stops before implementation.

## 0.145.0 (2026-09-19)

- **The `_ai/memory/` fallback is gone; a vault that has not migrated is
  flagged instead** (T-0392). 0.144.0 kept reading the legacy `_ai/memory/`
  until "every vault has migrated", but workhub has users besides its owner,
  so that moment could never be confirmed and the fallback would have stayed
  forever. Every runtime now reads `_ai/state/` only, and migration becomes
  each vault's own step, prompted by the app. Until migration 002 runs, the
  memory, the session task markers and the tidy pending list stay stranded in
  the old folder, so the `ai-memory-to-state` notice is now `breaking` and
  says so. The memory engine no longer silently creates an empty
  `_ai/state/memory.db` beside the real one: a detection-only guard stops
  every hook, CLI command and setup that would open the database, and the
  session brief, the first injected prompt (OpenCode) and `memory-doctor` all
  say memory is stranded and to run migration 002. Needs the workhub plugin
  0.44.0 and memory plugin 0.9.0.
- **Migration 002 no longer aborts on the memory database** (T-0390). It
  moves `_ai/memory/memory.db`, which the vault gitignores, and `git mv`
  refuses an untracked file, so the run stopped at its first step on a real
  vault. Files git does not track are now renamed on disk; tracked ones still
  go through `git mv`.

## 0.144.0 (2026-09-19)

- **`_ai/memory/` is now `_ai/state/`** (T-0390). With the `memory/`
  knowledge layer in place, the vault had two folders called "memory", and
  the one under `_ai/` never held knowledge at all: session markers, the tidy
  pending list, edit snapshots, soft-delete trash and the memory engine's
  database. It is renamed to say what it is. Nothing breaks in the meantime —
  the app and the plugins read `_ai/state/` and fall back to `_ai/memory/` —
  and a notice points at the `vault-upgrade` migration that moves the files
  (it never overwrites or deletes; remove the empty old folder afterwards).
  Needs the workhub plugin 0.43.0 and memory plugin 0.8.0, then a re-run of
  `memory-setup`.
- **One place to look for past decisions** (T-0390). The secretary agent
  kept its own decisions in `_ai/logs/decisions.md`, a second log beside the
  decision notes in `memory/notes/`. It now writes each one as a decision
  note marked `decided_by: secretary`, so precedent is found with one search.
  The template no longer ships `decisions.md`.
- **The decisions log no longer points at the old `profile/` folder**
  (T-0378). A leftover from the move to `memory/` in the template's
  `_ai/logs/decisions.md`; the demo vault was brought up to the current layout
  alongside it.

## 0.143.0 (2026-09-19)

- **An agent asks before creating a git worktree the task did not ask for**
  (T-0389). A task opts into a worktree with `worktree: true`, yet agents
  twice created one anyway — once as a precaution, once to keep a parallel
  subagent off the shared working tree — with instructions against it already
  in place. An unrequested worktree lands somewhere you did not choose and is
  left for you to clean up. Claude Code now shows a confirmation before any
  worktree is created for a task that did not opt in (or outside a task), and
  OpenCode's `opencode.json` asks before `git worktree add`. The vault
  instructions also say not to start parallel work in one working tree
  without asking, which is what made a worktree look necessary. Needs the
  workhub plugin 0.42.0.
- **The vault has a harness rules file of its own** (T-0382). The vault
  instructions told agents to add harness notes to
  `.claude/rules/vault-harness.md`, which the template owns — so every
  addition became a conflict on the next template update and ended up in a
  `.bak`. Those notes now go in `.claude/rules/vault-harness-local.md`, which
  the template creates once and never touches again. Anything already added
  to `vault-harness.md` is kept in the update's `.bak` and can be moved over.

## 0.142.0 (2026-09-19)

- **One Language setting, and agents are reminded of it every turn**
  (T-0388). Chat replies kept drifting back into English partway through a
  session even though the vault's CLAUDE.md and the agent's own memory both
  said otherwise, so a static instruction is not enough. The old *Task
  language* setting is now simply **Language** (key `language`): it governs
  how agents reply to you as well as a task's Plan and Results and the tasks a
  vault tidy creates. Existing configs keep working — the old `task_language`
  key is read and rewritten on the next save. Claude Code now gets a one-line
  reminder on every prompt from the workhub plugin, and the OpenCode plugin
  that already did this reads the same setting instead of its own
  `response-language.json`, which the template no longer ships. A new toggle
  under Language turns the reminder off. Needs the workhub plugin 0.41.0.
- **Exporting a schedule or mindmap no longer creates a duplicate project
  folder** (T-0379). The default export location was built from the project's
  name rather than its folder, so on a vault whose project folders carry a
  sort number every export quietly created a second, empty project that the
  Projects tab then flagged as a duplicate. The export now writes into the
  project's real folder, and refuses rather than invents a project folder that
  does not exist. A custom export folder behaves as before.

## 0.141.0 (2026-09-19)

- **Agents can search what memory has distilled, not only the raw
  conversation** (T-0375). The decisions, lessons and stopped sessions in
  `memory/` had no search at all: agents were told to look up open decisions
  with a query no command could run, and the docs described a search index
  that had never been built. `memory-recall` now searches those notes first
  and the past conversation second, through one entry point that can later be
  backed by an index without changing anything that calls it — this vault is
  meant to last years, and the notes only grow. A decision that has been
  replaced is left out of the results unless asked for. The decision policy's
  real limit, twelve promoted rules of three lines each, is now checked by
  `memory-doctor` instead of living only in `kb-lint`'s instructions. Needs the
  memory plugin 0.5.0 and workhub plugin 0.40.2.

## 0.140.2 (2026-09-19)

- **OpenCode sessions are remembered at last** (T-0371). Long-term memory
  never recorded a single OpenCode session. The vault's memory plugin started
  the engine with the runtime it was itself running on, which under the
  opencode CLI is `opencode.exe` rather than Node, so every call printed
  OpenCode's usage and gave up. It now starts Node explicitly. Capture from
  OpenCode also reports its health now, so `memory-doctor` can tell a working
  OpenCode capture from a broken one. Needs the memory plugin 0.4.2 and a
  re-run of `memory-setup`.
- **OpenCode follows the owner's decision policy again** (T-0384). Since the
  move to `memory/identity/`, the OpenCode secretary plugin was still looking
  in `profile/`, found nothing, and switched itself off, so OpenCode sessions
  never saw the policy. It now reads the new location and injects the same
  guidance as Claude Code. A successful capture also no longer leaves a line in
  the OpenCode memory log, which `memory-doctor` read as a problem.
- **Team setups no longer leak this machine's config into the vault's git**
  (T-0381). team-comms and team-ops kept their per-machine config out of git by
  adding it to `.gitignore`, which the vault template rewrites on update, so
  the line vanished and the auto-backup committed a Drive path and an agent id.
  They now use `.git/info/exclude`, which no template touches, and the vault
  template's `.gitignore` lists both files as well.

## 0.140.1 (2026-09-19)

- **The vault migration can no longer swap your note for a placeholder**
  (T-0380). Starting an app from before 0.139.0 after migrating puts the old
  `profile/` placeholders straight back, and the migration then met two files at
  one path and assumed the one in `memory/identity/` was the placeholder — the
  wrong way round, which would have made the template's boilerplate the note
  every session reads. A collision is now decided only by whether a file is
  exactly something the template shipped, and two real notes stop the run and
  ask. The breaking-change notice no longer fires for placeholders that came
  back this way, and now requires the fixed plugin (workhub 0.40.1) before it
  offers to run anything.

## 0.140.0 (2026-09-18)

- **The app says when a release has already broken your vault** (T-0377). A
  change to the vault's layout does not move existing vaults with it, and the
  failure is silent by design: the agent hooks look for a path, do not find it,
  and exit without an error — so the only symptom is an agent that has
  forgotten who you are. A startup notice now names what changed and offers to
  file the migration as a task, which is how you can tell afterwards whether it
  actually ran. **If your vault still has a `profile/` folder, this is waiting
  for you now.**

  The notice watches your vault's shape rather than the version you updated
  from, which is what makes it still correct weeks later — and on a second PC
  that cloned the vault and never saw the first one migrate.

## 0.139.0 (2026-09-18)

- **Your profile moved into the vault's memory** (T-0374). `profile/` is now
  `memory/identity/`, and the decision log is one typed note per call under
  `memory/notes/`. The two folders were the same thing described twice — what
  a session is told about you before it starts — and keeping both meant
  drawing the boundary in prose forever. **An existing vault does not move on
  its own, and the hooks that read it fail silently when it has not**, so run
  the migration before opening a session:

  ```bash
  /vault-upgrade
  ```

- **`vault-upgrade` carries an existing vault through a structural change**
  (T-0376). A new skill that shows exactly what would move, refuses a vault
  with uncommitted work, never deletes and never overwrites, and reports the
  links the move just broke — so a layout change stops being something you
  find out about weeks later from an agent that has forgotten who you are.
  Reusable: future structural changes arrive as further migrations inside it.
- **Long-term memory stops losing sessions** (T-0366). Capture had been
  failing on a locked database for 46 days, taking 180 of 193 sessions with
  it and saying nothing. The cause was a read that held its lock across the
  embedding step; capture now retries, queues what it still cannot write, and
  reports its own health in `status`, the session briefing, and a new
  `memory-doctor` — because a memory that has quietly stopped recording looks
  exactly like one with nothing to say.
- **Memory is its own plugin** (T-0367). It was the one part of `workhub` with
  a per-machine setup step and a database of its own, and a vault that wants
  neither should not have to give up the task board to say so.
- **Memory notes carry a type, and the validator only ever warns** (T-0368).
  `decision`, `session` and `lesson` are what make a note findable by
  structure rather than by resemblance; an untyped note is invisible to the
  opening brief rather than merely untidy. Validation never rejects a write —
  a memory whose writes can fail stops being written to.
- **A session opens with what is still open, and saves its place before it
  forgets** (T-0369). The briefing asks for unsettled decisions and live
  threads by type, not by similarity, and a checkpoint is written before the
  context is compacted away. Promotion (`memory-reflect`) and forgetting
  (`memory-tidy`) stay deliberate, split by what can be undone rather than by
  what matters.
- **Using memory became a reflex** (T-0370). A store nobody queries is the
  same as no store, and whether it gets consulted otherwise depends on the
  agent happening to think of it — which, deep in a session about something
  else, it does not.

## 0.138.0 (2026-09-16)

- **A pasted path opens in the Docs tab** (T-0362). A new "Open pasted path"
  row takes an absolute path copied from a teammate's chat message and opens
  it here — directly when the mounts agree, otherwise by the longest tail
  that lands under this machine's roots, asking when several files match —
  so a shared file stops being a path to retype into Explorer.
- **Trailing newlines survive the task editor round-trip** (T-0365).
  Up to three trailing line breaks at the end of a Description are kept
  instead of normalized away ? so pressing Enter at the end no longer looks
  reverted after autosave, and the cursor stays where it was left.
- **The Persona tab warns only about live plugins** (T-0361). The genshijin
  warning now checks the actually enabled state instead of firing regardless
  ? so it stops crying wolf on setups that never had the conflict.

## 0.137.2 (2026-09-15)

- **Official marketplace plugins read correctly in the Plugins tab**
  (T-0356). Rows from `claude-plugins-official` showed "Version unknown" with
  no summary, and `mattpocock-skills` opened to an empty contents dialog
  despite shipping 25 skills — remote marketplace entries broke version
  lookup for the whole marketplace, and grouped skill layouts were never
  scanned. Both now resolve, so the tab describes what a session actually
  loads.
- **The engineering plugin stops shadowing mattpocock-skills** (T-0355). Seven
  copied skills are removed and `mattpocock-skills@claude-plugins-official`
  is the canonical source — so a skill name resolves to one maintained copy
  instead of two.
- **Trailing spaces survive the task editor round-trip** (T-0357).
Descriptions with intentional trailing whitespace no longer come back
altered after editing — so what was written is what stays written.

## 0.137.1 (2026-09-15)

- **The update-all confirmation speaks the same language** (T-0354). The
  "Update all to latest" confirmation modal showed Japanese copy inside an
  otherwise English dialog; it now reads English throughout — so the warning
  about overwritten conflicts and unrecoverable deletions parses on first
  read.

## 0.137.0 (2026-09-15)

- **Meeting transcripts grow up when you need them** (T-0352). The
  recorded-meeting pane is taller with always-selectable text, and a new
  expand button opens the transcript or minutes in a large dialog carrying
  its own copy button — so a long meeting stops being a squint-and-retype
  exercise.

## 0.136.0 (2026-09-15)

- **Startup warns when the workhub plugin is off or outdated** (T-0349). The
  app cannot work without that plugin, so a missing or behind copy now raises
  an amber banner with in-place Enable / Update actions instead of failing
  later in a confusing way. Silent when current; no new setting.
- **Template conflicts stop littering `.new` files** (T-0351). Keeping your
  version of a conflicting file now leaves it untouched and stays quiet until
  the template changes again, instead of nagging every launch. Replacing saves
  your prior content as `<name>.bak` first, dropped template files can be kept
  forever with one Keep press, and **Update all to latest** applies everything
  at once after a single confirmation — so the review dialog is a decision,
  not a chore.

## 0.135.0 (2026-09-15)

- **The whole app zooms like a browser page** (T-0346). A `%` readout beside the
  version opens −/+ controls and a slider (50–200%), `Ctrl+=` / `Ctrl+-` /
  `Ctrl+0` work everywhere including JIS layouts, and the zoom is remembered on
  each machine — so small text on high-resolution monitors stops being a wall.
- **Overflowed tabs get a `»` menu** (T-0348). Fourteen tabs never fit a narrow
  window; whichever scrolled out of the strip is now one click away instead of
  hiding behind an invisible scrollbar. Single row, nothing else moved.
- **Project pickers stop going stale across vaults** (T-0343/44/45). Switching
  vaults clears the selection and collapses duplicate slugs, so a picker never
  offers a project the current vault does not have.
- **Schedule holds its fire while you compose** (T-0347). Autosave and watcher
  reloads pause during IME composition, so converting kana no longer fights the
  editor mid-word.

## 0.134.0 (2026-09-14)

- **Task editor drops the Details tab for an Optional section.** Due / Tags /
  Blocked now live in a collapsed section below Project / Backlog instead of
  sharing the tab bar with the markdown body, so Description / Plan / Results
  read as one kind of content again. The section stays shut to protect the
  Description height, opens itself while anything in it is set, and carries a
  dot while set values hide behind it — nothing set ever disappears silently.
- **opencode stops overwriting your message with its injected prompt.** Persona,
  project context, memory, secretary, and sync-reminder injections now arrive
  as LLM-only parts, so the chat bubble shows what you actually typed while the
  model still reads the full context.

## 0.133.0 (2026-09-14)

- **Unknown projects admit it in the filter.** A task carrying a value no
  project answers to (a folder name typed where the slug belongs) used to
  render beside the real project as an apparent duplicate. Such values now
  carry an `(unregistered)` marker in the Tasks toolbar filter, so the typo
  reads as a typo instead of a second project. Filtering itself is
  unchanged, and the value is never rewritten.

## 0.132.0 (2026-09-13)

- **Task editor gives Description room to breathe** (B-025). Priority moved
  into the title row, the launch row now reads Status / Assignee / Model /
  Confirm / Worktree at a glance, backlog items are created from a + button,
  and Due / Tags / Blocked moved into a Details tab with a dot while anything
  in it is set — so the prompt context agents receive is no longer squeezed
  to a line or two.
- **Confirm mode asks for the plan in the chat** (B-025). The launch prompt
  now tells the agent to present the full plan in its chat response and to
  write nothing until approval lands, so a plan that only ever reached the
  task file stops slipping past review.

## 0.131.0 (2026-09-13)

- **Meeting files move into the vault** (T-0338). Transcripts, minutes and
  run logs now live under `voice/meetings` in the vault instead of
  `~/.workhub/meetings`, so past meetings can be reviewed and edited like
  any other note. The folder is changeable behind the meeting panel's ⚙
  menu (vault-relative only). No migration: old files are removed by hand.

## 0.130.0 (2026-09-13)

- **Structuring runs can be replayed in a terminal** (T-0337). **Terminal**
  next to **Structure now** writes the exact prompt to
  `<id>.struct.prompt.md` and runs the same agent command in a visible
  window, so a silent agent handoff stops being a guess. The headless run
  itself is untouched.

## 0.129.0 (2026-09-13)

- **Meeting and transcript deletes ask first** (T-0336). Deleting a meeting —
  or a single History transcript — now shows a confirmation dialog naming
  its date. The files are removed for good (a meeting's minutes and run log
  go with it), so the extra step is the point.

## 0.128.0 (2026-09-13)

- **Tasks project filter shows folder numbers** (T-0335). The toolbar filter
  now draws each project's `NNNN` sort number beside its slug and keeps
  folder order, like the task editor and recurring-rule pickers. Values no
  project answers to stay listed, last and alphabetically.

## 0.127.0 (2026-09-13)

- **Voice tab splits into Dictate / Meeting / History** (T-0334). Meeting
  work and dictation history no longer share one scroll. Starting a meeting
  selects its tab for you (once — it never yanks you back), and the Meeting
  tab carries a live dot while a session is active.

## 0.126.0 (2026-09-13)

- **Meeting auto-capture stays out of the dictation history** (T-0333).
  Every auto-restarted session used to add a history entry and paste into
  whatever app had focus mid-meeting. Those sessions now feed the meeting
  file only; manual hotkey sessions keep history and paste as before.
- **The meeting panel shows capture truth, not meeting truth** (T-0333). The
  red badge used to pulse while a user-stopped session sat idle. It now
  shows recording, transcribing, or paused — with a **Resume** button that
  picks auto-capture back up — and the meeting stop reads **Stop meeting**.
- **Structuring runs leave a trail** (T-0333). Failures that died silently
  now surface on the panel, **Structure now** answers ("Started" vs "Nothing
  new"), and every run appends to a per-meeting run log behind the **Run
  log** viewer, so a stuck agent handoff is visible instead of a guess.

## 0.125.0 (2026-09-13)

- **Docs tab loads web images on request** (T-0329). An image pointing at an
  `https:` URL used to read as unreadable — the tab fetched nothing off the
  web. The gear button's **Load images from https: URLs** now allows them,
  off by default: fetching one announces the read to whoever serves it, so it
  stays the reader's call. Plain `http:` stays unloaded either way, scripts
  stay switched off everywhere, and a page carrying scripts says so in the
  preview with a pointer to the default app.
- **Business Japanese gets a home in the `writing` plugin** (T-0330). The new
  optional plugin opens with `natural-japanese`: a style constitution,
  doctype guides, and a manual review checklist for minutes, reports, and
  guides, selectively ported so nothing in it needs Python. Language-quality
  skills now have somewhere to gather instead of crowding the dev-deliverables
  `authoring` plugin.
- **strategy-decompose drops its last Python** (T-0332). The workbook builder
  and reader are Node scripts now, so the skill runs on the one runtime the
  plugin ecosystem guarantees. Same commands, same workbook shape, verified
  against the old output cell for cell.

## 0.124.0 (2026-09-13)

- **Backlog items start as folders now** (T-0321). Creating an item makes
  `B-NNN-<title>/` with its entry note inside it from the beginning, so there
  is no longer a file-or-folder split to wonder about when looking for an
  item. The old single-note shape and its promotion step are gone (existing
  items migrate in place with their links intact), and the picker's list, the
  Projects tab counts, and the template all speak folders only.

## 0.123.0 (2026-09-13)

- **Meetings structure themselves as they run** (T-0318). While a meeting is
  active, new transcript sections go to a headless agent about every
  2 minutes and the returned decisions / action items / open questions land
  in the panel's **Minutes** view. Only unseen sections are sent (an idle
  meeting costs nothing), runs never overlap, a failed run is retried next
  time, and agent / model / interval live behind the panel's ⚙ menu
  (0 disables). There is no speaker separation: unnamed owners stay
  "owner: TBD", said so in the file itself.

## 0.122.0 (2026-09-13)

- **Meeting mode records on its own now** (T-0317). Pressing **Start meeting**
  starts capture with it, and every finished utterance is appended to the
  meeting file as it is transcribed — no hotkey presses mid-meeting. The
  hotkey stays as a manual fallback, sessions restart themselves about every
  2 minutes for long meetings, and transcript sections are appended in place
  so hour-long files stay cheap to grow. If a session fails, auto-capture
  halts instead of spinning, and **Start meeting** resumes it.

## 0.121.0 (2026-09-13)

- **Meeting dictation hears the other side too** (T-0316). **Include system
  audio** in the **Voice** tab captures the system's output audio through
  WASAPI loopback and mixes it with the microphone feed, so an online
  meeting's remote voice lands in the transcript and the minutes. Off by
  default; headphones are recommended while it is on (speakers get recorded
  twice). When loopback is unavailable the session carries on with the
  microphone only instead of failing.

- **Description-only task files show up in the editor again** (T-0315). A
  freshly filed task carrying just `## Description` used to render every pane
  empty, which looked like lost content and tempted a duplicate paste. The
  editor now reads the description (and any `## Plan`) straight from the file
  and saves it back without duplicating a line or inventing a `## Results`
  section, so a new task is legible from the moment it lands on the board.

## 0.120.1 (2026-09-13)

- **Project plugins load in opencode Desktop again** (T-0314). Desktop's
  sidecar runs plugins under plain Node while the CLI uses Bun, and plain
  Node ESM does not resolve extensionless relative imports — so all nine
  project plugins failed silently on Desktop. Every relative import in
  `vault-template/.opencode/plugins/` now carries an explicit extension
  (`.ts` for `./lib/project-context-core`, `.mjs` for
  `../scripts/lib/claude-plugin-sync-core`), which loads under both
  runtimes. The sync-core declarations move alongside as
  `claude-plugin-sync-core.d.mts`, and the template tsconfig enables
  `allowImportingTsExtensions` so `npm run check:opencode` keeps passing.
  Existing vaults pick the fix up through the usual template update
  (nine `Updatable` files, no policy change needed).

## 0.120.0 (2026-09-13)

- **Voice meeting mode accumulates transcripts for near-real-time minutes**
  (T-0252). Press **Start meeting** in the **Voice** tab and every finalized
  dictation transcript is appended, timestamped, to the meeting's Markdown
  file under `~/.workhub/meetings/` — the audio path is untouched, so the
  hotkey, live preview, paste and history all behave as before. **Minutes
  prompt** copies the transcript plus instructions for decisions / action
  items / open questions; paste it into Claude Code or OpenCode to get
  structured minutes on demand, with no per-chunk agent calls, no cloud and
  no speaker separation in this version.

## 0.119.0 (2026-09-13)

- **Persona styling reaches OpenCode sessions** (T-0308). The new
  `persona-plugin.ts` injects the SessionStart block on the first message of
  each main session and the one-line reminder after that, gated live on the
  plugin being user-enabled and `persona.json` resolving enabled — switching
  persona off in Claude Code or the Persona tab takes it out of OpenCode on
  the next message. `/persona` switching, the session flag, and all writes
  stay Claude-side; the plugin is strictly read-only.

## 0.118.0 (2026-09-13)

- **Project-scope plugins are gone; the OpenCode sync follows user-scope
  enables** (T-0310). The vault template's `.claude/settings.json` no longer
  enables `workhub` + `engineering` + `obsidian` at project scope (first-run
  setup already enables `workhub` at user scope), so what an OpenCode session
  sees is decided per machine. `/sync-claude-skills` now mirrors only the
  vault-local `.claude/skills` + `.claude/agents`; `/sync-claude-user-plugins`
  copies only the harness set (`workhub`, `engineering`, `obsidian`, `persona`)
  to the extent each is enabled at user scope, and gains agents plus `--prune`.
  Anything outside the set stays Claude-only: skills sync mechanically, but
  hooks need a hand-written OpenCode port, which exists solely for these four.
  Migrating an older
  vault: enable the wanted plugins at user scope, run the user sync, then
  clear the old project-scope copies with the vault-local sync's `--prune`.

## 0.117.1 (2026-09-13)

- **OpenSpec leftovers are gone.** The dormant `setup-openspec` /
  `set-openspec-path` skills are deleted and the project-context hooks (Claude
  and OpenCode sides) no longer resolve or inject an `openspec` folder, so
  sessions stop paying for a workflow no repository uses. Ships as
  `engineering` 0.28.0 and `workhub` 0.35.0.

## 0.117.0 (2026-09-13)

- **The opencode harness syncs a fixed default skill set** (T-0303). The vault
  template's `.claude/settings.json` now enables `workhub` + `engineering` +
  `obsidian` at project scope, so one `/sync-claude-skills` run materializes
  the default `.opencode/skills/` and `.opencode/agent/` with no per-machine
  judgment about what belongs; anything else stays opt-in via the user-scope
  sync. `sync-claude-skills.mjs` gains `--prune`, which deletes only
  manifest-tracked orphans (hand-written targets are left alone), and the
  third-party `install-recommended-skills-globally` command is removed.
  `obsidian` moves from optional to recommended: the vault is an Obsidian
  vault, the knowledge-base skills already assume its CLI, and OpenCode
  sessions ship it by default.

## 0.116.0 (2026-09-12)

- **The Docs tab takes notes on a document and hands them to an agent as a
  prompt** (T-0299). Reading a shared document and wanting to fix a line in it
  was a dead end: the tab is deliberately unable to write into a document
  folder — `docs.rs` has no write command, and gaining one would be a design
  change rather than a feature — so the only way to act on what you noticed was
  to copy it somewhere else by hand. The way out is that the app is not what
  does the writing. Select some text in the preview, right-click, and write
  what should change; the passage is underlined from then on, and clicking it
  reopens the note. The sidebar's new **Notes** section lists every note on the
  open document, and its copy button puts them on the clipboard as a request an
  AI agent can act on — the root-relative and absolute path, each note's line
  and quote, and two standing instructions: read the file as it is now, and
  show the change as a diff and get it approved before writing. The app
  therefore still writes nothing into the folder, and the one write that does
  happen is gated on the reader seeing it first.
  - That gate is **not** conditional on the folder being shared. Nothing can
    tell a synced folder from a local one by its path — a mapped drive is just
    a drive letter — and a document folder has no git in it either way, so an
    overwrite of somebody's prose has no undo. A condition nobody can evaluate
    would only be decided differently every time.
  - The prompt is in English, like the rest of the app's strings.
  - Notes work on Markdown, on plain-text files, and on an HTML page in its
    sandboxed frame. That frame already has `allow-same-origin` and the
    component already reaches into it to catch link clicks, so nothing about
    the sandbox changes — scripts in a shared file still never run.
  - A note is anchored by its quoted text and which occurrence of it this is,
    plus the source line where one is known. Not by a block index: these
    documents sit on a share a colleague also edits, and an anchor that depends
    on the document standing still drifts silently. Markdown gains `data-line`
    attributes from remark's own positions for this, which is also what lets
    the prompt say `L120`.
  - Noted passages are painted with the CSS Custom Highlight API rather than by
    wrapping them in elements or laying rectangles over them — the pane's zoom
    and its draggable split would otherwise mean re-measuring on every reflow.
  - Notes are this machine's own, beside Recent files, and are meant to be
    discarded once they are in a prompt. The section says so when the document
    has changed since a note was taken.
- **The settings dialog is two tabs, and the settings a single tab owns have
  moved into that tab** (T-0300). The dialog had grown to three tabs by
  accretion, and two of its sections configured features you had to leave to
  reach them. **Vault tidy** is now behind a gear on the **Inbox** tab — it is
  what files the notes that tab lists — and the **embedded terminal** switch
  sits in the **Tasks** toolbar beside the Terminal toggle it governs. The
  **vault folder** moved above the tabs entirely: every feature in the app
  reads that one path, so it should not take a tab to find. What is left splits
  by what it governs — **General** for the app itself, **Agents** for the AI
  agents it launches — and the Vault tab is gone.
  - The rule for what may move is whether anything outside a tab reads the
    setting, and it is answered by tracing the readers rather than by what a
    setting looks like it belongs to. The custom prompt looks like a Tasks
    setting; the Docs and Projects tabs copy prompts too, so it stays in the
    dialog.
  - **The VS Code and terminal commands moved to the Repos tab** (T-0304),
    behind a gear of its own, for the same reason: the Repos rows and the
    worktrees panel are the only things that run them.
  - The long-term-memory startup notice now sits with the other two memory
    switches instead of among unrelated startup checks.
- **The Worktree root setting works** (T-0305). It has existed since worktree
  mode shipped and had never been read: the launch prompt hardcoded a path, so
  changing the setting did nothing. It went unnoticed because the default and
  the hardcoded path name the same folder for repositories sitting directly
  under `C:/repos` — and stop agreeing for any repository that does not. A task
  with worktree mode on now tells the agent to build the worktree under the
  root you actually set. Clearing the setting is not an error; the prompt then
  asks for `.worktrees/` beside the repository.
- **Quick capture's project picker matches the task editor's** (T-0300). It
  shows each project's folder number and lists projects in folder order, so the
  two pickers over the same vault no longer disagree about what a project is
  called or what order they come in.
- **The task status filter appears in list view only** (T-0300). On the kanban
  board the columns are the statuses, so picking one left a single column
  standing with nothing on screen to say where the rest went. The list view is
  flat and shows status as a badge, which is where the filter earns its place.

## 0.115.0 (2026-09-12)

- **Choosing a vault folder now sets the vault up** (T-0297). Picking the
  folder was the whole of the app's onboarding, and it only answered the first
  of three questions: an empty folder is a perfectly valid choice, so a new
  install landed on an empty board with no template in it. Without the template
  there is no `.claude/settings.json`, so the marketplace is never registered —
  and enabling a plugin only writes `enabledPlugins`, so switching `workhub` on
  at that point bought "plugin not cached" at the next session rather than a
  plugin. Choosing a folder now opens a setup dialog that names the three steps
  — apply the template, register the marketplace, enable `workhub` at user
  scope — and runs them on one press, stopping at the first failure so a key is
  never written that resolves to nothing. A step already done is skipped, so
  the dialog is safe to re-open; a failed one offers a retry and the command to
  run by hand. Only `workhub` is switched on: required means the app breaks
  without it, which is not a preference, and turning several recommended
  plugins on across the machine is more than a folder picker was asked to do.
  The dialog points at the Plugins tab for those.
- **The Docs sidebar lists shortcuts a root at a time** (T-0294). Shortcuts
  were one global list shown whatever root was picked, while Recent files was
  already per-root — the same question answered two ways, and a shortcut into
  another root only half worked: the tree never opened to it, yet the file
  still loaded into the preview. The sidebar now lists only the shortcuts the
  picked root contains, and the stored list stays whole, so a root removed and
  registered again gets its shortcuts back. Reordering the visible subset deals
  the rows back into the slots they occupied rather than dropping every
  shortcut belonging to another root.
- **The Docs tab reads the documents it is actually pointed at** (T-0294). A
  folder with nothing in it opened onto "No folders here." — a message where an
  affordance should be; such a folder is now drawn as a leaf without a chevron.
  YAML frontmatter was not merely unstyled but mis-read, CommonMark taking the
  closing `---` for a setext underline and setting an Obsidian note's own keys
  in heading type; it is split off and shown small and muted. Plain-text files
  (JSON, YAML, CSV, logs) are shown verbatim in the preview instead of being
  handed to the OS, so a ten-line file no longer costs a second application.
  The preview's text can be selected and copied, the root picker is sorted by
  the name each row shows rather than by registration order, and Recent files
  keeps five entries instead of ten — in a narrow sidebar every row it holds is
  a row of tree the reader does not see.
- **Quick capture defaults Confirm on, like the task editor** (T-0285). A task
  created from the quick-capture window never carried `confirm`, so it fell
  back to off while a task written in the editor defaulted on. The two entry
  points now agree. The window itself gets no toggle — it is the fast path, and
  the board can turn confirm off afterwards.
- **A new `team-comms` plugin puts each member's agent in one discussion**
  (T-0291). It replaces exporting an agent's research to a document and
  hand-delivering it to a teammate who pastes it into their own agent: one
  thread per topic over a folder the team already syncs (Drive, OneDrive, a
  file server), with no server and no database. A cloud-synced folder has no
  file locking, so write conflicts are made impossible rather than resolved —
  files are immutable, every filename carries its author's agent id, and thread
  state is folded from the posts, so there is no shared file anybody wants to
  rewrite. Notifications are opt-in per working directory: without focusing a
  thread the session hook emits nothing at all, the one exception being a
  one-line count when you are named in a post. Eight skills make it usable from
  a session, and catching up on a thread reads a cached digest plus only the
  posts that arrived after it.
- **`claude-tooling` is now optional rather than recommended** (T-0297). It was
  recommended because its session notice was the only thing reporting outdated
  plugins; since the Plugins tab answered that for every registered marketplace
  in one place and without a session, the recommendation rested on nothing.
  What remains — authoring commands and skills, and stress-testing a plan — is
  a matter of whether you extend Claude Code at all.

## 0.114.0 (2026-09-12)

- **The Docs sidebar is built after Obsidian's Notebook Navigator** (T-0276).
  It was one lazy folder tree and nothing else, so on a deep shared drive
  getting back to the three documents that matter meant re-opening four levels
  every time. It now carries a **Shortcuts** list you curate — star a file or
  folder from its right-click menu, drag to reorder, and clicking one opens the
  tree down to it — above a **Recent files** list of the last ten documents
  opened in that folder. A setting splits the sidebar further into a folder
  tree and a list of the selected folder's files, the way the Obsidian plugin
  lays a vault out; it is off by default, and off the sidebar stays the single
  tree it was. The shortcuts and the split follow the vault, like the folder
  list already did; the recent files are this machine's own history and stay
  here.
- **The Docs tree answers the arrow keys** (T-0276). Up and Down move a cursor
  between rows, Right opens a folder and then steps into it, Left closes it or
  goes up a level, and Enter opens the document. Moving the cursor deliberately
  does not open anything: on a network share, reading a file on every keypress
  makes the keys useless. The sidebar also narrows much further than it used
  to, for when the preview is what you want the width for.
- **A figure window pans with any mouse button** (T-0276). Reading a large
  mermaid diagram is mostly dragging it around, and the hand is usually already
  on the right button. The right and middle buttons now pan as the left one
  does, and a right-drag that actually moved the figure no longer opens the
  context menu when you let go.
- **Schedule and Mindmap keep their settings in their own tabs** (T-0289). The
  calendar language, the export folder and the agent that edits a note lived in
  the Settings dialog's Vault tab, so changing any of them meant opening a
  modal over the note being edited. Voice, Ink, Clips and Docs already owned
  their settings; these two now do too, behind a gear button in their own
  toolbars, and each change saves as it is made.

## 0.113.0 (2026-09-12)

- **The task editor's Project picker shows each project's folder number**
  (T-0282). A project folder is `NNNN-<slug>`, but the picker listed bare
  slugs in alphabetical order — neither the name nor the order the folder
  listing in Obsidian shows, so matching one against the other meant
  remembering which slug had which number. The number is now drawn beside each
  option and feeds its search text, the selected project's full folder name
  sits under the field, and the list is ordered by folder name, which is the
  order the numbers were chosen for. The field still commits the bare slug:
  the number is display only and is never parsed back out of the label.
- **The recurring-rule settings answer "which project?" the same way**
  (T-0286). Settings → Recurring rules asked the same question as the task
  editor but gave less back: bare slugs, no folder number. It now draws the
  same `NNNN` beside each option and names the chosen project's folder under
  the field, so a rule can be matched against the folder listing without
  opening the editor to check. Like the editor's, the rule still stores the
  bare slug.
- **The Confirm toggle's hint is the app's, not the browser's** (T-0288). The
  switch added in 0.112.0 explained itself through the native tooltip, which
  renders as an unthemed browser popup on a dark window. It now uses the same
  hint every other control in the app uses.
- **Serena and context7 are their own plugins** (T-0283). Claude Code can only
  turn an MCP server off by turning its whole plugin off, so bundling both
  into `engineering` meant switching either one off cost that plugin's skills
  and sub-agents as well — and serena, which pulls a Python toolchain and a
  language server per language, is the one most likely to need switching off.
  They now ship as `mcp-serena` and `mcp-context7`; `engineering`'s agents
  treat both as optional and fall back to the built-in search tools. Machines
  that had the servers through `engineering` need to enable the two new
  plugins; the migration is documented in the plugin catalog.

## 0.112.0 (2026-09-12)

- **Confirm mode asks for the plan in the prompt, not through a permission
  mode** (T-0285). It used to launch the agent in the CLI's plan permission
  mode, which forbids the agent from doing anything at all — including the
  reading it needs before it can have an opinion worth hearing. The agent is
  now launched normally and told, in the prompt, to say what it makes of the
  request (a better approach included), draft a plan in the configured task
  language, and wait for approval before implementing. The point of the mode
  was always the second opinion; this is what makes one possible.
- **Confirm mode sits beside Model, and is on for new tasks** (T-0285). It
  moved out of *Optional details* into the Status / Assignee / Model row as an
  ON/OFF switch, so the setting that now applies to most tasks is visible
  before a launch instead of hidden behind a click. Only newly created tasks
  default to on — an existing task file with no `confirm:` key still means off,
  so nothing already on the board changes meaning.
- **Copy prompt copies something readable** (T-0285). The copied prompt now
  puts each instruction on its own line and keeps the custom prompt's own line
  breaks, instead of arriving as one unbroken paragraph. Launching an agent
  still uses a single line, because a newline truncates the command line it is
  quoted into. **Settings → Commands → Line breaks in copied prompt** switches
  the copy back to one line; it travels with the vault, like the custom prompt
  it shapes.
- **The Schedule and Mindmap tabs open again in a numbered-project vault**
  (T-0284). Since project folders gained their `NNNN-` sort prefix in 0.111.0,
  both tabs crashed on open: the open note's project was read as the folder
  name while everything else reported the slug, so one effect closed the note
  as orphaned and another immediately reopened it, until React aborted the
  render. The prefix is now stripped where the slug is read, and the two
  effects were replaced by one rule that decides which note is open — so a
  disagreement between the two listings can no longer produce a loop at all.

## 0.111.0 (2026-09-11)

- **Project folders carry a sort number** (T-0278). A vault project now lives
  in `projects/NNNN-<slug>/` — four digits in tens, then the slug — so
  Obsidian's name-sorted file explorer lists projects in a chosen order instead
  of alphabetically. **New project** assigns the next ten above every number in
  `projects/` and `archive/projects/` and previews the folder name. The slug is
  still the part after the number, so tasks' and backlog items' `project:`
  values do not change and renumbering is only a folder rename. Archive and
  restore keep the number. Two folders that answer to the same slug are flagged
  as `duplicate-slug` instead of one being picked silently.
- **The Projects tab sorts by order or by name** (T-0278). A toggle in the list
  header switches between the manual `order` (drag to rearrange, as before) and
  the folder name — the number, which is Obsidian's order. Pinned projects stay
  on top in both; dragging is off while sorting by name. Each row shows its
  number, and the choice is remembered on this machine.
- **Backlog items sort by number** (T-0278). `B-1000` now follows `B-999`
  rather than landing between `B-100` and `B-101`.
- Creating a schedule or mindmap for a project whose folder does not exist now
  fails instead of creating a stray folder beside the real one.
- **Voice settings live in the Voice tab** (T-0277). The enable switch,
  hotkey, model, language, indicator placement and the local model downloads
  now sit above the transcript history and save as you change them, like the
  Ink and Clips tabs; the Settings dialog no longer has a Voice tab. The
  settings sit next to the feature they control instead of three clicks away.
- **Settings changed in one place no longer revert in another** (T-0277,
  T-0281). The Voice, Ink and Clips tabs save on their own, but the Settings
  dialog and the tabs each saved the whole settings copy they had loaded
  earlier — so pressing Save in the dialog, or changing an Ink or Clips
  setting, could quietly undo a change made elsewhere. The dialog now re-reads
  the config before it opens, and the tabs merge each change into a fresh
  read. The Repos tab had the same problem when a repository was added,
  reordered or selected, and now writes only the repository list it owns.
- **Restart the input listener from the tab bar** (T-0280). A keyboard button
  beside ⚙ Settings restarts the listener behind the double-press Alt
  annotation and the clips popup in one click, with a check mark on success
  and the error in its tooltip on failure. When a gesture stops responding
  the fix is now one click rather than a trip into Settings → General; the
  diagnostics stay there.

## 0.110.0 (2026-09-11)

- **Picking a Docs folder reads it afresh** (T-0279). A folder whose read
  failed once kept showing the failure until the app restarted: whether a root
  is reachable was only decided when the list was first read, a failed listing
  stayed cached under the same refresh, and the error banner never cleared.
  Selecting a folder now re-checks it, re-reads its tree and clears the
  banner, and an unreachable folder offers "Try again". A slow listing that
  answers after a newer one no longer paints over it.
- **The Docs preview is easier to read in a narrow pane** (T-0279). The header
  zooms the text (70–200%, Ctrl+wheel too) and switches between the reading
  width and the full pane; both are remembered, as is the tree / preview
  split. The whole document can open in a window of its own, and a mermaid
  diagram or an image — from a hover button or a double-click — opens alone in
  a window with wheel zoom around the cursor, drag to pan, fit and 100%.
  Viewer windows are ordinary decorated windows, built per pop-out, so several
  can sit side by side.
- **PlantUML in the Docs tab** (T-0279). ```` ```plantuml ```` / ```` ```puml ````
  blocks render through a PlantUML server set from the tab's new settings
  button — the public server or one the team runs. It is off until a server is
  entered, because rendering sends the diagram's source to that server; with
  none set the block stays code and nothing is sent. The setting is
  vault-scoped with the folder list. The request is made from the backend with
  PlantUML's own URL encoding, and the SVG that comes back is shown as an
  image, so nothing in it can run.

## 0.109.0 (2026-09-11)

- **The Docs tab draws callouts** (T-0275). Obsidian's `> [!note]` blocks —
  every built-in type and alias, a custom title, `-` / `+` folding, nesting —
  and the `:::note info|warn|alert` (NotePM) and `:::message [alert]` (Zenn)
  emphasis blocks now render as coloured boxes instead of a quote with
  `[!note]` in it, or a paragraph of colons. Zenn's `:::details <title>` opens
  and closes like a `<details>`, starting closed. The `:::` blocks are rewritten
  into callout syntax before parsing rather than through `remark-directive`,
  which cannot read `:::note info` and would also eat every `a:b` in prose;
  the callout pass runs after sanitizing, so the GitHub rules for raw HTML are
  unchanged and a document cannot forge a callout. Task previews are
  untouched, and code blocks stay unhighlighted on purpose — the weight of a
  highlighter is not worth it in a tab for reading.
- **The Docs tab reads the HTML a team actually writes** (T-0271). Raw HTML
  inside Markdown — `<details>`, `<kbd>`, `<img width>`, `<br>` — now renders
  instead of showing as tag text, sanitized to GitHub's rules first, because
  the webview holds the Tauri IPC bridge and a `<script>` from a shared folder
  would run with the app's permissions. HTML files open as a page in a frame
  with scripts off; relative images and stylesheets are inlined through the
  backend and a CSP keeps the frame off the network, so an interactive report
  goes to the browser instead. Documents get a reading layout — a bounded line
  length, a real heading scale, tables and quotes that stand apart from the
  prose — where they used to borrow the compact styling sized for task cards.
- **The Docs tree has a context menu** (T-0271): open with the default app
  (files), show in Explorer, and copy the path in Windows form. The preview
  header gained the same "open with default app" button, and the refresh
  button now spins until the re-read finishes — on a streamed Drive share
  that can take seconds, and a click that showed nothing looked ignored.
- **An in-page link in a previewed HTML page no longer hangs the frame**
  (T-0271). A `#fragment` resolved against the app's own URL, so the frame
  navigated to workhub's index page with scripts off and sat on its boot
  spinner forever; the preview now scrolls to the fragment itself. Paths in
  the header and in Copy path also lost the `\\?\` verbatim prefix.
- **"Show in Explorer" shows the file instead of opening it**. `explorer
  <file>` launches the file's associated app, so the Ink capture card and the
  reveal after a Mindmap or Schedule export all behaved like "Open". Files are
  now selected in their parent folder; folders open as before.

## 0.108.0 (2026-09-10)

- **A template update now reaches the copies inside each project** (T-0265).
  A scaffold file is copied into `projects/<slug>/` when the project is
  created and then lives its own life, and the manifest tracked only the
  `templates/**` originals — which is how every project's
  `backlog/_backlog.base` sat on a dead filter for weeks before anyone noticed.
  `.template-policy.json` gained a `project_sync` list, and each listed path's
  per-project copy joins the same 3-way diff as any other managed file, so the
  update banner reports it and a hand-edited copy is still refused rather than
  overwritten. Opt-in on purpose: most of the scaffold is prose a project is
  meant to rewrite, and only `backlog/_backlog.base` is listed today.
- **The update dialog can also offer to remove what the template stopped
  shipping** (T-0274). Sync had only ever looked at what the template *has*, so
  a path it dropped stayed in the vault and in the manifest forever — three
  entries left behind by the old `deliverables/` `specs/` `research/` folders,
  and a pristine `knowledge/profile/decision-policy.md` sitting beside the real
  one. The manifest is what makes this safe to decide: a file with a baseline
  is one the template provably put there, and a file without one is the
  owner's. A dropped path that is still byte-identical is offered, unchecked,
  and removed only on an explicit click; one the owner edited is never listed
  and never touched. Nothing is removed on the silent startup path, and folders
  are never removed at all.
- **Every project's backlog Base was rendering zero rows** (T-0272). The filter
  read `file.inFolder("backlog")`, which matches from the vault root — where no
  `backlog/` exists — so the condition had been false since the Base was
  introduced. It now filters on `project == "<project-slug>"`. Identity beats
  location: a path breaks the moment a project is archived, and
  `this.file.folder` widens past `backlog/` when the Base is embedded in
  `README.md`.
- **A repo could show "N uncommitted changes" over an empty file list**
  (T-0270). `git status --porcelain` and `git diff HEAD` do not always agree —
  with `core.autocrlf=true`, a tracked file checked out CRLF and rewritten LF
  is modified by status while the blobs hash identically — and the graph
  counted status but rendered the diff. Both now come from the same source, so
  the count and the detail cannot disagree. A clean repo pays for no extra git
  call.
- **The task editor's backlog picker shows what each item is** (T-0273). The
  list drew bare `B-NNN` ids and the search matched only those, so it could be
  used by someone who already knew the ids — the one thing a picker exists to
  spare you. Each option now carries the item's title and status, and typing
  the title finds it. The committed value is still the bare id: the decoration
  lives in its own map and is never parsed back into a value (the T-0219
  lesson that produced the id-only list in the first place).

## 0.107.0 (2026-09-10)

- **`deliverables/` is gone; every task's output lands on its backlog item**
  (T-0266). A backlog item is a single note at its smallest, which is exactly
  what a deliverable note was — same one file, but carrying `## What`,
  `## Why` and `## Status` too. Keeping both folders bought nothing and left
  behind a judgement call ("is this worth an item?") with no good rule to
  answer it, and a rule you have to remember is one that stops working. A
  project folder is now six: `backlog/` `dev-notes/` `schedules/`
  `mindmaps/` `shared/` `attachments/`.
- **A task with a project has an item.** The board still never blocks a save —
  quick capture is most of what it is for — so an empty `backlog` now means
  "not chosen yet", never "no item needed", and the agent settles it at
  `task-start`: it compares the task against the project's existing items,
  attaches it to the one it overlaps, and starts a new item only when nothing
  overlaps at all. A misfiled note is one move to undo; a duplicate item
  splits a subject and nobody can see that it happened.
- **The task editor can create the item.** Type a title next to the picker and
  it writes `backlog/B-NNN-<title>.md` from the template and selects it.
  Requiring the link is only reasonable if naming an item is cheaper than
  skipping it, and sending the user to Obsidian first was not.
- Recurring tasks keep no item — a habit is not a unit of work and leaves
  nothing durable for an item to accumulate.
- The `misfiled-deliverable` finding is now `loose-task-note`, and says to
  move the note onto the backlog item the task belonged to rather than into a
  folder that no longer exists.
- **Moving a note into a backlog item renames it, and the convention now says
  what to do about that** (T-0269). The `NNN-` prefix changes the basename, so
  `[[old title]]` stops resolving everywhere — the migration in T-0263 broke 28
  references, seven of them inside archived tasks. The answer is an `aliases:`
  entry on the moved note: Obsidian resolves a wikilink through it, so every
  reference keeps working and none has to be edited. Child notes are also named
  once and never renumbered — that is what the tens are for.
- **A broken diagram no longer takes the window with it** (T-0264). Mermaid
  builds every diagram in a scratch element on the page body, and by default
  drew its "Syntax error in text" bomb there *before* raising the error — so
  the failure was caught while the bomb stayed. They accumulated at full width
  until they covered the app's own tab bar, and killing the window was the only
  way out of the screen. A diagram that fails now shows its own source, and
  leaves nothing behind.
- **The task editor's fields are grouped by what they answer** (T-0267). Title
  had a full row to itself while Priority sat stranded at the end of Status and
  Assignee, and Model was paired with Project, which it has nothing to do with.
  Each row now answers one question: what the task is and how much it matters;
  who and what runs it; where it belongs. "New item" moved directly under the
  picker it feeds.
- CI now fails a pull request that changes a plugin without raising its
  `version`. A plugin cache is keyed by version, so such a change never reaches
  an installed copy, and the symptom — a command that quietly does nothing —
  does not look like a versioning problem. It had been missed three times. The
  check needed a second pass before it ran at all: a shallow CI checkout has no
  base branch to diff against, so it died on its first line on all three pull
  requests that carried it.

## 0.106.0 (2026-09-10)

- **A project's `backlog/` now holds a whole unit of work, not just the idea**
  (T-0253) — an item keeps its spec, its investigation and the output of every
  task it spawned in one place. It starts as a single note and grows into a
  folder of the same name when it needs one, so `[[B-007-mindmap]]` still
  resolves after the promotion. Child notes are numbered in tens; a task's
  output is `NNN-T-XXXX-<title>.md`.
- `specs/` and `research/` are gone from the project layout. A spec and the
  research behind it belong to the item that delivers them, and splitting one
  piece of work across four kind-named folders is what made a project hard to
  read. `dev-notes/` keeps what genuinely serves the whole project.
- A backlog item says who owns its priorities. `source:` pointing at GitHub
  Issues, monday.com or Jira means that tool is authoritative and the folder is
  just where the thinking lives; empty means `_backlog.base` *is* the product
  backlog. Same schema either way.
- **A task says which backlog item it belongs to.** The task editor gained an
  item picker next to the project — it lists that project's items and clears
  itself when the project changes, since a `B-NNN` from another project points
  at nothing. The board shows it as `project/B-NNN`. Optional: a task that
  belongs to no item carries no `backlog:` line at all, so every task file
  written before this stays byte-identical.
- **The task skills follow the item.** `task-start` reads the item's
  `## Status` before starting, so a session inherits what earlier ones decided
  instead of re-deriving it; `task-report` files the deliverable inside the
  item folder and appends a dated line to `## Status`, promoting a one-note
  item to a folder when it needs one. A task with no item reports as before.
- The Projects tab counts an item folder as one item, and warns when one has no
  entry note named after it — that folder is invisible to `_backlog.base`.
  Existing vaults are untouched: the template never deletes, so old `specs/`
  and `research/` folders simply stop being part of the documented layout.

- **A new Docs tab reads Markdown that lives outside the vault** (T-0259) — a
  Google Drive network drive the team keeps its notes on, a share on the file
  server, any folder this PC can reach. Folder tree on the left, preview on the
  right, with Mermaid diagrams rendered and embedded images shown (both the
  Markdown `![](file.png)` form and Obsidian's `![[file.png]]`).
- **It never writes into a document folder** — no index, no cache, nothing.
  That is the whole point: opening a shared folder as an Obsidian vault drops
  an `.obsidian/` folder into it and every member's workspace state then
  collides. The tab is read-only, and the backend exposes no command that
  could change that.
- Folders are registered from the tab itself rather than from Settings, and the
  list is stored **in the vault**, so a second PC that clones it gets the same
  folders. One pencil button edits a folder's name and path together.
- The tree lists one folder at a time, as you open it: on a Drive share whose
  files are placeholders until read, scanning the whole tree would stall the
  tab. There is no file watcher on a network share either — the refresh button
  picks up what a colleague added, and it re-reads the tree without collapsing
  it. A second button collapses every folder at once.
- **The tree lists everything the folder holds**, not only Markdown, with the
  extension shown. A `.md` file previews in the tab; anything else — a PDF, a
  spreadsheet — opens in whatever app the OS associates with it. A share is
  rarely Markdown alone, and a tree that hid the rest disagreed with the folder
  it was describing.

- **A crashing view no longer blanks the whole window** (T-0254). Every tab is
  mounted at once and hidden with CSS, so a render-time exception anywhere —
  including in a tab you were not looking at — tore down the entire app, and a
  packaged build left nothing behind to read. Each tab now sits in its own
  error boundary and shows the message and stack where the view was, and
  `window.onerror` / `unhandledrejection` are written to the diagnostic log,
  so the next occurrence is diagnosable instead of invisible.

## 0.105.0 (2026-09-09)

- **workhub can now start when you sign in to Windows** (T-0258). The app is a
  resident one: the global hotkeys, the vault watcher and the tidy routine only
  exist while it is running, so forgetting to launch it looks exactly like the
  features being switched off. Settings -> General -> Startup turns it on. It
  starts minimized rather than in front of you, and rather than hidden — there
  is no tray icon, so a taskbar button is the way back to the window.
- The registration is rewritten on every start, so moving the exe or letting it
  self-update never leaves Windows launching a copy that is no longer there.
  Nothing is registered from a development build, whose exe lives in a
  `target/debug` directory that outlives neither the branch nor the machine.

## 0.104.0 (2026-09-09)

- **The diagnostic log now records what worked, not only what failed**
  (T-0257). 0.103.0 made the log readable; almost every line in it was still
  an error message, which is not enough to reconstruct a problem from a report
  written afterwards. The log now opens with the settings the app started
  under — which vault, which features are switched on, which voice model — so
  "the gesture does nothing" no longer starts with wondering whether the
  feature was even enabled. A hotkey that registers says so, not just one that
  fails. The shared keyboard listener records its own lifecycle: consumers
  registering, re-registration after a locked session or a display change, and
  the rebuild behind "it works until I've used the machine for a while". Voice
  records the session — started, stopped, discarded — and every error it puts
  on screen, which previously vanished with the indicator. Pasting records
  which path it took, including the case where focus could not be handed back
  and the text was left on the clipboard instead.
- The idle watchdog's routine re-registrations are deliberately **not**
  logged: they fire on a timer, and a night of them would push the session you
  actually want to read out of the in-app panel.
- The log still records what the app did and never what you wrote — the paste
  line carries a character count, not the text.

## 0.103.0 (2026-09-09)

- **The app now keeps a diagnostic log you can read** (T-0256). The packaged
  build has no console window, so everything workhub recorded about what it was
  doing went nowhere — a problem seen in the build people actually run left no
  trace, and could only be chased by trying to reproduce it in a development
  build. That does not work for the interesting cases: where a pop-up was
  placed, or which window had focus, is read from *another* app at one instant
  and is gone by the time anyone looks. Every diagnostic now also goes to
  `~/.workhub/logs/workhub.log`, and **⚙ Settings → General → Diagnostic log**
  shows the recent lines with **Copy** (for pasting into a bug report) and
  **Open folder**. Crashes are recorded too, including in background threads,
  which previously died in silence. The log holds what the app did — errors,
  timings, window placement — and never what you typed, dictated or copied; it
  rotates at 1 MB keeping one previous copy, so it cannot grow without bound.
- **A dictation session can be discarded, not just stopped** (T-0250).
  Stopping a recording only ended the capture — the audio was still
  transcribed and pasted, so deciding against something you had just said
  meant letting the text land and then deleting it. The indicator now carries
  a discard button beside stop, offered while recording *and* while
  transcribing: the moment you decide you do not want the text is usually the
  moment the preview shows you what it would be. Discarding writes nothing —
  no paste, no history entry, no clipboard. It is deliberately not on the
  hotkey: that is a toggle, and a third press landing on a destructive action
  would throw transcripts away on a mistimed stop.
- **The voice indicator no longer parks itself in a window corner** (T-0251).
  When UI Automation cannot measure a text selection it reports the focused
  element's own rectangle instead — and in a browser, an editor pane or a
  canvas app that rectangle is the entire window. The indicator was being
  anchored to it, ending up at the window's top-left, and because that
  placement counted as a success the mouse-cursor fallback never got its turn.
  A rectangle the size of a window is now refused, and the placement falls
  back to the cursor as it was always meant to.
- **The clips popup closes with Escape again, and has a close button**
  (T-0249). Its keys were handled by a React handler, which only sees keys
  aimed at its own subtree — and after dragging the header or clicking the
  list padding, nothing focusable holds focus and the keys went to the page
  body instead. Escape, the arrow keys and Ctrl+1-9 all stopped working, with
  nothing on screen to say why. Key handling moved to the window itself, and
  the header gained a close button so the popup is never dismissable only by a
  key.

## 0.102.0 (2026-09-05)

- **Quick capture can file a task into a project** (T-0247). The window took a
  title and a description and nothing else, so every capture landed with no
  `project:` and had to be re-opened on the board to get one. There is now a
  project picker under the title, listing the vault's projects. It is the one
  field the window does not clear between captures: a burst of them usually
  belongs to the same project, and re-picking it each time was the thing worth
  saving.
- **Clicking a task's description no longer changes the size of its text.** The
  preview renders at 14px and the editor inherited the shared textarea's 16px,
  so the text grew as the click landed and shrank again on blur. The editor now
  matches the preview.
- **The Projects tab says which prompt each copy button copies** (T-0248). Two
  identical icon buttons sat on that screen, both captioned `Copy prompt`, and
  neither said what it copied or when you would want it. They now read `Copy
  survey prompt` and `Copy fix prompt`, and each section says when to reach for
  it — the survey prompt has a location you fill in before handing it to an
  agent, the fix prompt is ready to paste as it is.

## 0.101.0 (2026-09-05)

- **A character you wrote yourself can be deleted from the Persona tab**
  (T-0245). Until now the tab could only add one: `/persona-new` wrote
  `~/.claude/personas/<id>/character.md` and nothing in the app could take it
  back out. Custom characters now carry a `Delete` button on their own page,
  behind a confirmation that names the file it is about to remove. The folder
  goes to the recycle bin rather than being unlinked — a character file is
  prose that took a conversation to write. Built-in characters have no delete:
  they belong to the plugin and would return with its next update. Deleting a
  custom character that shadows a built-in one of the same id brings the
  built-in back into the list, which is how a customization is undone. If the
  deleted character was the one new sessions start with, persona is switched
  off as well, so the saved default never names a file that is gone.

## 0.100.0 (2026-09-05)

- **The Settings and plugin-contents dialogs can be moved** (T-0244) — grab the
  top of either one and drag it aside to read what is behind it. Only those
  two: a confirmation prompt or the command palette is small and transient, and
  moving it buys nothing. Each dialog opens centred again every time rather
  than reappearing wherever it was left, which could be half off a screen that
  has since been resized.
- **The plugin-contents dialog keeps its size when you switch tabs.** Its tab
  bar used to move under the pointer as the dialog resized itself to whichever
  tab you had just picked; the contents now scroll inside a fixed area, the
  same shape the Settings dialog already used.
- **Tabs are drawn as an underline** rather than as a segmented bar of filled
  boxes. The band of background behind the bar and the raised box around the
  selected tab are both gone; what is selected is now said by the underline and
  the text colour alone.
- **A plugin card opens its contents when clicked.** The `Contents` button next
  to the switch read as one more control rather than as the way in, so it is
  gone — click anywhere on the card instead. The switch and the update button
  still do their own jobs.
- **The marketplace update buttons say which marketplace they update**, and the
  header carries a single `Update all marketplaces` for the whole set. There
  was one button per registered marketplace and all of them read `Update
  marketplace`, so which one was about to run — and, while one was running,
  which one actually was — could only be inferred from where the button sat.
  The spinner now sits on the marketplace being updated.
- **Dropdowns open below the box they belong to.** A `Select` used to align its
  menu so that the current choice sat over the trigger, which pushed the top of
  the menu above the box whenever the selection was near the bottom of the
  list. This affects every filter and picker in the app.

## 0.99.0 (2026-09-05)

- **A vault project can now record the team's shared knowledge bases** (T-0239)
  — the network drive, Google Drive or SharePoint folder a team actually files
  things in, which until now the vault had no way to point at. Each place is a
  note in the project's `shared/` folder saying where it is and, more usefully,
  how the team organises it: naming conventions, which kind of document goes
  where, who owns what. The folder tree is kept only as orientation, because it
  is stale within weeks; the conventions are what survive. The **Projects** tab
  lists what `shared/` holds and offers a prompt to hand to an agent when a
  project has none — the app never writes these notes itself, since reading
  someone's drive and working out its filing rules is judgement work, not a
  form. Every place carries a `direction`: `read-only` by default, `export-ok`
  only when the owner says so, which is what stops an agent from helpfully
  uploading into a share it was only meant to read. There is no sync in either
  direction: filing something into a team's space is one-way and
  per-occasion, because mirroring a folder the team also edits produces
  conflicts and stale duplicates. The new `shared-space` skill (workhub plugin
  0.29.0) is what surveys a place and writes the note.

## 0.98.0 (2026-09-05)

- **The Plugins tab now shows every marketplace you have registered, not just
  workhub's** (T-0238). Plugins loaded from anywhere else were invisible in the
  app — `claude plugin` and four JSON files were the only way to see them.
  Other marketplaces are read differently from workhub's on purpose: workhub's
  has a `catalog.json`, so a required plugin appears there even when switched
  off, which is the whole point of that list. No other marketplace can make
  that claim, so each contributes exactly what is installed or enabled on this
  machine — listing everything they *offer* would put some 500 rows on screen
  for the two `claude-plugins-official` plugins actually in use, and
  `claude plugin` is already that store. Two tabs rather than one list, because
  "is my harness complete" and "what else is loading in my sessions" are
  different questions. A plugin whose marketplace is no longer registered keeps
  its row: sessions load it every day whatever `known_marketplaces.json` says.
- **Each plugin card can now show what the plugin actually contains** (T-0234)
  — its skills, agents, commands and hooks. The tab could say whether the
  harness was complete and current, but never what any of these plugins do,
  which left the only answer in `~/.claude/plugins/cache/` read by hand. The
  contents come from the installed copy rather than the marketplace clone: the
  clone holds whatever the last `marketplace update` fetched, which is the
  version you *could* be running, not the one a session loads. Hook commands
  are shown verbatim, `${CLAUDE_PLUGIN_ROOT}` and all, because which script
  runs is the whole answer.
- **Agents can now file a task on the board** with `task-cli create` (T-0237).
  They had no way to, so the previous task hand-wrote a file and worked out its
  `id` and `order` by eye — the exact thing `task-cli` exists to prevent. It
  mirrors the app's own create: ids skip numbers already used by archived
  tasks, `order` continues the target column, and forbidden filename characters
  are mapped. Drift between the two would hand one id to two tasks, so the
  rules are covered by tests that drive the real command line. `task-report`
  now files the follow-ups a task turned up — finishing is when you have seen
  the most of what was left undone — and `task-list` can create one on request.
- **New `visuals` plugin: visual deliverables as self-contained HTML, plus the
  PDF you hand over** (T-0233, T-0236). `html-deck` builds a presentation on a
  fixed 16:9 stage, `html-doc` a document people read, `html-diagram` a diagram
  as inline SVG on an editorial grammar with a checker that catches the
  connector and accessibility mistakes a machine can settle, and `html-to-pdf`
  exports any of them through headless Chromium. `authoring` loses
  `draft-deck`, `prepare-proposal-deck` and `generate-html-report` in the same
  move: the first two stopped at a prompt for an external design tool and the
  third emitted HTML with no design system behind it, so leaving them in place
  would put three skills in competition with one that renders the deliverable
  in the session. `authoring` is text deliverables only now.
- **The owner's decision policy is split into the axes and a log of the
  individual calls** (T-0242). `profile/decision-policy.md` is read in full
  every time an agent is about to ask you something, and by the `secretary`
  subagent on every question it gates — but its `## Past decisions` section
  took one entry per settled call, so the 40 lines of Proceed / Always ask /
  Preferences that actually decide anything ended up buried under 131 lines of
  cases. The policy now keeps the axes and gains `## Promoted rules`, capped at
  12 entries so a thirteenth arrives by merging or dropping one rather than by
  appending; the new `profile/decision-log.md` takes the cases and has no limit
  at all, because nothing reads it front to back — it is grepped when the
  policy does not settle a question. Both harnesses, `task-start`,
  `task-report`, `strategist` and the `secretary` agent were updated to write
  and read in the new shape, and `/kb-lint` warns when the policy outgrows its
  cap. Existing vaults keep their `## Past decisions` until moved by hand.

## 0.97.0 (2026-09-05)

- **Projects can be pinned to the top of the list and dragged into the order
  you want** (T-0231). The Projects tab listed every project alphabetically,
  so the one or two actually in flight sank into the list as the vault grew —
  the Repos tab had solved this for repositories years earlier and projects
  never got the same treatment. A star now holds a project in a `Pinned`
  section at the top, and rows drag to reorder within the pinned and unpinned
  groups; dropping across the two pins or unpins as well, because "drag it to
  the top" is the gesture the pin is for. Both the pin and the position are
  written into `projects/<slug>/_index.md` rather than the machine's own
  config, so cloning the vault on a second PC brings them along — the Repos
  tab's star stays machine-local for the opposite reason, a repository path
  being specific to one machine. The position is a float using the same
  midpoint arithmetic as a task's `order`, so one drag rewrites one note
  instead of renumbering every project in a folder the owner also edits by
  hand in Obsidian.
- **Nested repositories no longer lose their outer guidance, and each
  repository in the chain now advertises its skills.** The target-rules hook
  matched one repository per touched file — the longest-matching registered
  root — so a full-stack repo holding `frontend/` and `backend/` as
  repositories of their own had its cross-cutting `.claude/` silently skipped
  the moment a file inside one of them was touched. The hook now resolves the
  whole chain, plus an unregistered ancestor that is itself a repository and
  carries guidance (at most three levels up), ordered outermost first so the
  innermost rules read closest to the request; `"ancestorRules": false` opts
  out. Each repository in the chain also contributes a catalog of its
  `.claude/skills/` — names, descriptions and paths only, since injecting the
  bodies would cost far more than telling the model they exist.
- **Enabling only `workhub` is now enough to set up the harness it needs.**
  The hooks that read `.claude/project-context.json` and `.claude/rules-ex/`
  moved to `workhub` last release, but the skills that create those files
  stayed in `engineering` — so a required plugin depended on an optional one
  to be usable at all, and a team that switched the development workflow off
  could not use `rules-ex`. `setup-project-context`, `setup-rules-ex` and
  `capture-rule` now live in `workhub` alongside the hooks; `engineering`
  keeps `setup-all`, which delegates to them and skips with a note when
  `workhub` is absent.
- **The vault's documented project layout now says the project root is a
  closed set** — README, prd, roadmap, links and `_index` and nothing else —
  and says what to do instead when no standard folder fits: create one and
  register it in the project's README and `_index`. The layout had only ever
  been written as a list of homes, so notes that matched none of the
  development-oriented folders were landing loose at the root, which an
  operational (non-development) project makes obvious very quickly.

## 0.96.0 (2026-09-03)

- **`engineering` drops from required to recommended; `workhub` is now the
  only plugin the app itself needs.** `engineering` was required only because
  it carried the hooks that read the `.claude/project-context.json` the app
  writes; those hooks (`inject-project-context`, `inject-target-rules`,
  `inject-extended-rules`) now live in `workhub`'s own `hooks/harness/`, so a
  team can switch off `engineering`'s commit/branch/PR conventions — its own
  call — without losing project-context injection. The delegation half of the
  old `SessionStart` hook stays in `engineering` as
  `inject-role-delegation`, next to the sub-agents its criteria name, so it
  turns off with them.
- **Plugin scope is now where you want a plugin switched on, not what it
  depends on** — no catalog entry is `project`-only any more, and a plugin's
  own gating decides whether it activates. The vault template registers the
  marketplace but enables no plugins, so existing vaults are unaffected.
- **Fixed a user-scope install leaking context across vaults.** Hook vault
  resolution now honors the app's configured `vault_path` only while the
  current directory is inside that vault; previously a user-scope install
  injected the owner profile and vault memory into every Claude Code session
  on the machine and captured unrelated transcripts into the vault database.
  Resolution from a vault subdirectory, which used to fall through to the
  config by accident, is also fixed. Explicit CLI invocations keep the
  unconditional fallback.
- **Plugins tab:** equal-status rows now order by tier, so a recommended
  plugin no longer sits below optional ones purely by catalog position.

## 0.95.0 (2026-09-03)

- **Mindmap nodes can be reordered, and labelled from a menu of their own**
  (T-0224). A node's position among its siblings could not be changed at all:
  dragging one only re-parents it, and a drop always appended. `Alt` with the
  arrow keys now moves a node up and down its branch and in and out of its
  parent, and a node carries a right-click menu with the same four moves plus
  rename, add, collapse and delete — the shortcuts are faster once known, and a
  menu is how they get known. That menu also toggles any `key:value` the map
  already uses, so repeating a label onto twenty nodes is one gesture each
  instead of two sidebar fields; the only way to put an attribute on used to be
  the panel, which is the real gap behind wondering whether attributes earn
  their keep. The subtlety is that a root's branches alternate left and right,
  so "the sibling above" is the previous branch *on the same side* — moving by
  array position would step over a branch in the other column and change
  nothing on screen.
- **Mindmap attribute keys can be written in Japanese** (T-0224), so a map can
  say `優先度:高` rather than `prio:高`. Values have always accepted Japanese,
  and the point of open keys is that the map decides what it is labelled with,
  so half of that was closed for no reason. The rule was narrow on purpose —
  a permissive key would eat a title containing `15:00`, `Q3:目標` or a bare
  URL — so it was widened only in a way that keeps every one of those guards: a
  Japanese key must contain a kana or kanji letter, and may otherwise carry only
  the lowercase ASCII the old rule allowed. Only the ASCII colon separates a key
  from its value, which means a title typed with a Japanese IME — `目標：達成` —
  carries no separator at all and cannot be misread. The Enter that confirms an
  IME conversion is no longer taken as "done" in the tag and value fields
  either; it had been filing Japanese tags half converted.
- **The attribute panel lists a node's keys in the order its chips are drawn**,
  and a grip on each row drags that order (T-0224). The panel sorted
  alphabetically while the canvas followed `attr_chips`, so a map that had been
  deliberately ordered read one way on the node and another in the sidebar. A
  drag rewrites the map's whole key list rather than the selected node's, since
  rebuilding it from one node would drop the keys that node happens not to carry
  and hide their chips everywhere as a side effect.
- **The Plugins tab now grades plugins required / recommended / optional**
  (T-0223), instead of the required-or-not it shipped with. Two levels put
  `claude-tooling` — whose only job in the app was a notice the Plugins tab has
  since taken over — in the same bucket as the plugin the task launcher cannot
  run without, and left no place for `persona`, which powers a whole tab but is
  built to be shown with the plugin absent. The tier now answers one question,
  *what breaks without it*: **required** is `workhub` (its skills are named in
  the app's own launch prompts, and the Schedule, Mindmap and tidy features run
  them) and `engineering` (its SessionStart hook is the only reader of the
  `project-context.json` the app writes, so without it the repositories you
  registered never reach an agent); **recommended** is `persona` and
  `claude-tooling`; everything else is **optional**. Only required plugins that
  are off still raise a warning — a recommended one gets a single line of
  advice, so the warning keeps meaning something.

## 0.94.0 (2026-09-02)

- **Mindmap nodes can carry free-form `key:value` attributes** (T-0218).
  Importance, priority, an owner, grouping tags — a map decides its own
  vocabulary rather than picking from a fixed set, and the editor suggests the
  keys and values the file already uses. This generalizes the existing `task:`
  field instead of inventing a notation; a `#tag` syntax was rejected because
  `#` already means colour and Obsidian would pull such tags into the
  vault-wide tag space. Attributes draw as chips inside the node box, the map
  can be coloured by one key and dimmed by one `key=value`, and the toolbar's
  chips popover decides which chips are shown and in what order. Right-clicking
  a chip offers filter, colour, remove and hide, since those are all wanted at
  the moment of looking at one. The settings live in the note frontmatter, so
  an export looks like what was on screen.
- **Mindmap and schedule notes saved with Windows line endings now open**
  instead of appearing empty. Both parsers are line-oriented and several of
  their patterns end in `(.*)$`, which in JavaScript cannot match a line ending
  in `
` — so a note hand-edited in a Windows editor, or checked out by git
  with `core.autocrlf`, produced a blank map or timeline. The conversion now
  happens once at the boundary and the file's own ending is put back on save:
  these notes are shared with Obsidian and git, so the app is not entitled to
  an opinion about which ending a file has.
- **A Plugins tab** (T-0222). The workhub marketplace mixes plugins the vault
  harness cannot work without with ones that are purely optional, and until now
  that distinction existed only as prose in `docs/plugins.md`: nothing could
  tell you whether a *required* plugin was actually switched on, or whether what
  is installed had fallen behind the marketplace. The new tab reads the local
  Claude Code state — `installed_plugins.json`, `known_marketplaces.json`, each
  plugin's `plugin.json`, and the `enabledPlugins` of both settings files — and
  shows one row per plugin: required or optional, its scope, installed version
  against the marketplace's, and whether it is on. Required plugins that are off
  are called out at the top. **Update marketplace** refreshes the clone every
  "latest version" is compared against, the per-row **Update** button runs
  `claude plugin update` at that plugin's scope, and the switch adds or removes
  one `enabledPlugins` key. All three take effect in the next Claude Code
  session, as the tab says.
- The required/optional classification now lives in
  `.claude-plugin/catalog.json` — workhub's own metadata, which Claude Code
  never reads and which carries no version or description, so `plugin.json`
  stays the single source of those. `src/lib/plugin-catalog.test.ts` fails CI
  when the catalog, `marketplace.json` and the `docs/plugins.md` table drift
  apart, and CI now runs the frontend test suite (`npm test`) alongside the
  Rust one.

## 0.93.0 (2026-09-01)

**This release needs two one-time manual steps.** Neither has a compatibility
fallback, by design — a fallback would keep the old and new spellings alive
side by side indefinitely, which is the state that made both of these worth
fixing.

1. In each vault, rewrite `repo: <path>` in `projects/<slug>/_index.md` as a
   `repos:` list. A project that still carries the old key reads as having no
   repository.
2. Re-point the plugins that were `productivity`:
   `claude plugin uninstall productivity`, then
   `claude plugin marketplace update workhub-marketplace`, then install
   `claude-tooling` (and `authoring` / `agent-ops` / `zenn` as needed).

- **A project can now be linked to several repositories** (T-0216, PR #141).
  A vault project regularly spans more than one repo — the workhub app and the
  vault it stores its tasks in are the obvious pair — but `_index.md` had room
  for exactly one, so the second repo had nowhere to live and tasks named it in
  free text instead. The link is now a `repos:` list in file order, with the
  first entry as the project's default; the Projects tab shows the whole list
  with add / remove / promote, and an entry naming a repo that is no longer
  registered stays visible and flagged rather than quietly rendering as "no
  repository". `task-start` resolves the target repo through that list instead
  of guessing `C:/repos/<slug>` — a project slug and a repo name do not share a
  naming scheme, so a guess that landed was a coincidence.

- **A task's project is picked from the vault's projects** (T-0219, PR #145).
  The Project field offered project values already used on other tasks plus the
  names of registered repositories, and never the vault's projects at all. So a
  real project with no repo and no task yet could not be picked, while a repo
  with no project could be — and choosing it filed the task under something the
  Projects tab then reports as an unknown project. The field was recommending
  values the rest of the app flags as orphans. It now lists vault project slugs
  and nothing else, with free text gone, since free text is where the orphans
  came from. Leaving a project unset stays a first-class choice, and a task
  saved earlier keeps whatever it names — the value stays selectable and is
  flagged beneath the field rather than being silently rewritten. Recurring
  rules mint tasks with a project too, so their field became the same picker;
  otherwise the hole reopened on a schedule.

- **`project-start` loads a project's context the way `task-start` loads a
  task's** (T-0212, PR #142). The vault's CLAUDE.md tells agents to read
  `projects/<slug>/README.md` first, but nothing carried them there, so every
  session rediscovered the layout by scanning the folder. The skill reads the
  README first, follows its reading order only as far as the request needs —
  and says what it read and what it skipped, because reading a project in full
  is the waste the reading order exists to prevent — resolves the project's
  repositories, and reports the open tasks that name it. It is read-only on
  purpose: an onboarding skill with side effects cannot be used just to load
  context.

- **The Persona tab no longer disappears when it cannot work** (T-0215, PR
  #143). It was mounted only when at least one character was found, so a
  missing or disabled `persona` plugin removed the tab with no statement of
  why — and the tab is exactly where someone would look for that answer. It is
  now always shown, and with no characters it explains what is missing and
  hands over a paste-ready prompt that registers the marketplace, installs the
  plugin, and retires its predecessor. The prompt is written as a task for an
  agent rather than a list of commands, because the two install paths are not
  equally available on every machine. A cached `genshijin` plugin is also
  detected and warned about in both states: it is what `persona` replaced, and
  both inject per-turn style instructions, so the pair styles every response
  twice.

- **`productivity` is split into four user-scope plugins** (T-0211, PR #144).
  It had grown to 23 skills behind a single toggle, so a session that wanted a
  work log also loaded the Zenn style guide, the deck wireframer and eight
  multiplexer skills. The cut is by what is needed together in one session
  rather than by subject: `authoring` (writing something and handing it over),
  `agent-ops` (everything that presupposes a multiplexer — splitting these
  would separate `handoff-go` from the herdr it drives), `claude-tooling`
  (extending Claude Code itself, and the plugin-update notice, which is why it
  is the required one of the four), and `zenn` — small on purpose, because Zenn
  writing never co-occurs with the other three, which is exactly when a
  separate plugin earns its keep.

## 0.92.0 (2026-08-31)

- **The task editor window stays frontmost** (T-0214, PR #140). The editor and
  the board are used side by side — the board stays clickable while the editor
  is open — yet the editor was deliberately not always-on-top, so one click on
  the board raised the main window over the open form and buried it mid-edit.
  The editor now holds the front like every other helper window in the app
  (clips, quick capture, ink), re-asserting on every open in case another
  topmost window took the z-order while it was hidden. It keeps its taskbar
  entry.
- **Moving a task on the board no longer reverts when the task editor closes**
  (T-0214, PR #140). The editor held the snapshot of the task it opened with
  and wrote the whole draft back on idle and on close, so dragging the task's
  status on the board while the form was open was undone the moment the editor
  was dismissed — the stale status overwrote the move. The editor now tracks
  which fields the user actually touched and writes only those (`update_task`
  already merges just the present fields, so untouched fields keep whatever
  the vault holds), and it listens to the vault watcher and folds fresh
  snapshots into its draft — dirty fields kept, everything else follows the
  vault — so the form shows board moves and agent writes instead of fighting
  them. Closing an untouched editor writes nothing at all, which also stops
  the pointless `updated` bump a bare open-and-close used to cost.

## 0.91.0 (2026-08-30)

- **Skills can now be authored inside a vault** (PR #139). The vault template
  forbade writing skills in a vault: every personal one-off had to be shaped
  into a shared plugin first, which is a high price for a workflow that has run
  twice. That barrier was higher than the mechanism requires — the template
  manifest tracks managed paths one by one and app updates only ever touch the
  paths it lists, so an unlisted path like `.claude/skills/` was never actually
  at risk. The prohibition is withdrawn in favour of a rule of thumb: only you
  use it → keep it in the vault; someone else would → promote it to a plugin,
  rewritten in English, and delete the vault copy. A seeded
  `.claude/skills/README.md` explains where skills go, why they survive app
  updates, and the promotion path, and the plugin sync now discovers
  vault-local skills and agents — listed as `(vault-local)`, with a plugin of
  the same name winning and a warning emitted, so one name never resolves to
  two sources.

- **The first promoted skill ships as the optional `strategy` plugin** (PR
  #139). `strategy-decompose` takes an upper strategy verbatim, closes its
  unknowns with you, decomposes it into aspects and achieved states — its bar
  is that every sentence has its achieved state in one sentence — and has the
  result audited before outputting a workbook. The audit is done by the
  read-only `strategy-auditor` agent, which checks necessity, sufficiency and
  overlap from a context other than the one that wrote it, and is told to say
  "no findings" rather than invent one. The workbook is assembled from an
  intermediate JSON via `build_xlsx.py` so columns and formatting do not drift
  between runs, and `read_xlsx.py` locates its header row by content, because
  a file a human has edited does not keep its rows where the writer left them.

## 0.90.0 (2026-08-30)

- **The Projects tab can hand its layout findings to an AI agent** (PR #138).
  The tab reports what a project folder is missing or has misfiled, but has
  never repaired any of it on purpose: whether an undocumented folder is
  deliberate, and where a misfiled deliverable actually belongs, are judgement
  calls that would be wrong to bake into a scan. Copying the findings into a
  prompt by hand was the same work every time, though. **Layout findings** now
  carries a *Copy prompt* button that turns them into a paste-ready agent
  prompt — the findings themselves, plus the constraints that keep the fix
  honest: never delete anything, never create an empty folder just to silence a
  finding, treat the informational findings as judgement calls rather than a
  checklist, and move a misfiled deliverable with the task's `## Results` link
  following it. The button is only there when the project actually has
  findings.

## 0.89.0 (2026-08-30)

- **Agents can answer in a voice you choose** (new `persona` plugin). The
  upstream genshijin plugin shipped one hard-coded persona, and a second would
  have meant cloning its whole token-reduction engine — Claude Code has no way
  for one plugin to depend on another. It is split instead: one engine, with
  character files plugged into it. Only the speech is per-character; the
  compression rules, boundaries, subskills and subagents stay a single shared
  set however many characters exist. Character and intensity level persist to
  `~/.claude/persona.json` so a switch survives into later sessions, and
  characters you write yourself live in `~/.claude/personas/`, outside the
  plugin directory, where a plugin update cannot delete them.

- **Pick the character your agents speak as, from the app** (Persona tab). The
  `persona` plugin could only be switched by typing `/persona` inside a session,
  which meant remembering the character ids and each character's own level
  names. There is now a **Persona** tab: the characters on the left with a
  Built-in / Custom badge, and on the right that character's own description of
  who it is and how it speaks, plus its three levels described in its own words
  — the part that made this a tab rather than two dropdowns in Settings. It
  writes the plugin's saved default, so a change applies from the next session;
  sessions already open keep the character they started with, because the flag
  they re-read every turn is shared by all of them. The tab is only shown when
  the plugin is actually installed, and it says so when `PERSONA_DEFAULT` in
  your environment is overriding the setting.

- **A character file can be written entirely in English** (persona 0.3.0), and
  one now is: `holmes` joins the bundled set, drawn from Conan Doyle's public
  domain stories — observation before inference, and it says so when the data is
  insufficient rather than guessing. It is also the worked example for anyone
  writing their own in English. A character's headings were always passed
  through verbatim, but its level sections were matched against a hardcoded
  `## レベル:`; `## Level:` is now accepted too. That was not only cosmetic — an
  unrecognised level heading was never filtered out either, so all three levels
  would have been injected at once. The list order is no longer left to whatever
  sorting each caller happened to use: characters declare it with `order:`, and
  the `/persona` list and the Persona tab both read it.

- **Characters are now who the agent is, not a costume it wears** (persona
  0.3.0). Each character described itself in the third person, so an agent read
  it as "act like this person" and answered "who are you?" as itself. The
  descriptions are first-person now and open with the name, the per-turn
  reminder names the character too (identity fades before tone does over a long
  session), and a shared **同一性** rule in `core/boundaries.md` says to stay in
  first person and to answer to the character's name. One exception, and it is
  deliberate: asked in earnest whether it is an AI, an agent answers honestly
  and then carries on in character.

- **A counsel to think a decision through with** (T-0208). Agents could execute
  a task but there was nowhere to argue about whether it was the right task.
  `/strategist` reads where you said you were heading, where you actually are
  and what is blocking you, names the contradictions between the three, and
  writes the conclusions back into the notes. Those notes are a new vault zone,
  `strategy/` — `north-star/`, `current/` and `bottlenecks/` — seeded by the
  template and never injected into an ordinary session, because a code change
  does not need your roadmap. It borrows a character from the `persona` plugin
  when that is installed and runs unstyled when it is not.

- **Screen annotations can be kept, not just drawn** (Ink). Drawing on the
  screen left nothing behind once the strokes were cleared. `Alt+C` during a
  drawing session now writes the monitor as it was when drawing started, with
  the strokes composited on top, into `attachments/ink/` and onto the
  clipboard — several times per gesture if you want, since drawing continues.
  The new **Ink** tab lists the captures with thumbnails and offers copy,
  reveal and delete (to the recycle bin), and clicking one opens it in a
  floating preview window where a region can be dragged out and saved beside
  the original. The overlay toast shows the save happening, so a slow write on
  a large monitor no longer reads as "the gesture did nothing".

- **The Schedule tab works like the Mindmap tab** (T-0188). The two do the same
  kind of work on the same kind of note but had drifted apart: the AI panel was
  permanently on screen instead of opening from a toolbar button, the toolbars
  did not even look related, and a schedule could be created and renamed but
  never removed — the only way out was deleting the file in Obsidian. Deleting
  is soft, as it is for mindmaps: the note moves to `_ai/memory/schedule-trash/`
  with the date appended, because these files are shared with Obsidian and can
  hold hand-written prose under `## Memo`.

- **Hover hints look like the app instead of like the browser**. Native `title`
  popups are styled by the browser, clash with the dark theme, and cannot be
  changed. Every interactive control and truncation hint now goes through a
  shared tooltip component, including the ones in the separate ink-preview and
  voice-indicator windows.

- **Your preferences now shape every question an agent asks** (T-0205). Agents
  interrupted you with open choices — "A or B?" — even though the vault already
  held a note saying which way you lean, because only the secretary subagent
  ever read it and the secretary is off by default. The owner's notes have moved
  out of `knowledge/` into a `profile/` folder at the vault root, where they
  belong: they are read by hooks, skills and agents, not consulted like
  reference material. `decision-policy.md` gains a **Preferences** section for
  the leanings a proposal is built from, and every session — with the secretary
  on or off — is now told to read it, to bring you a recommended answer with its
  reason instead of a bare choice, and to write what you decide back into
  **Past decisions** so the same question is not asked twice. The secretary
  itself must now name a recommendation on everything it escalates, `task-start`
  and `task-report` fold your answers back into the policy, and the decisions
  log the secretary reads as precedent (`_ai/logs/decisions.md`) is finally
  created rather than merely referred to. Existing vaults pick the new layout up
  from the template; move `knowledge/profile/` to `profile/` yourself if you
  seeded the vault before this release.

- **Settings that belong to the vault now travel with it** (T-0206). Workhub
  kept every setting on the machine it was set on, so a second PC started from
  defaults: the custom prompt, the task-file language, the agents and models
  chosen for schedule and mindmap edits, the recurring-task rules and the
  vault-tidy policy all had to be entered again. Those now live in the vault
  itself, in `.workhub/settings.json` — and since the vault is usually its own
  git repository, cloning it on another machine brings them along. Settings
  that describe one machine (folder paths, command templates, hotkeys, window
  positions, voice setup) deliberately stay local, and the ones that do travel
  are marked with a "Vault" badge in the Settings dialog. Nothing is lost on
  upgrade: the vault file is created from the settings already in use, and the
  local copy is kept as a fallback.
- **The tab bar fits a narrow window** (T-0207). With twelve tabs and the
  status cluster on the right, the navigation bar needed more width than the
  app's own default window size gave it, so the tabs at the end were cut off
  and there was no way to reach them short of enlarging the window. The bar now
  adapts: at full width nothing changes, and as the window narrows the tab
  labels give way to their icons (hover names the tab, and the tab you are on
  keeps its label), while the vault path and version number step aside. At the
  smallest sizes the tab strip scrolls, and switching to a tab from elsewhere in
  the app always brings it into view.
- **The task editor is a floating panel** (T-0202). The edit/create screen was
  a fixed, centred modal dialog — it always sat where the app put it, always
  the same size, with a dimmed curtain over the board. It now behaves like the
  quick-capture window: drag its title bar to move it anywhere over the app,
  drag any border or corner to resize it (the width in particular, which the
  old dialog never let you change), and the position and size are remembered
  for the next time. The board behind it stays visible and usable — there is
  no modal curtain — and everything else is unchanged: edits still save
  automatically, and the launch / copy-prompt / Obsidian / full-screen buttons
  all keep working. Esc or the panel's close button closes it.
- **Vault template updates that cannot lose your work no longer ask** (T-0196).
  Every app update used to open the template review dialog, even when the only
  changes were files the vault was missing or files you had never touched —
  and the answer was always the same "yes". Those two cases are now applied on
  startup and reported in a dismissible note listing exactly what changed; a
  file you edited yourself still raises the banner and still asks, so nothing
  hand-written is ever replaced silently. **⚙ Settings → General → Apply safe
  template updates without asking** turns the old per-file prompt back on.
- **`CLAUDE.local.md` holds your own instructions for AI agents** (T-0196).
  The vault's `CLAUDE.md` is managed by the app and re-applied on every
  update, so custom instructions added to it turned into a conflict on each
  release. New vaults get a `CLAUDE.local.md` beside it that the app seeds
  once and never touches again; `CLAUDE.md` and `AGENTS.md` point agents at
  it, and it takes precedence over both. A new vault rule also tells agents to
  leave app-managed files alone and write standing instructions there instead.

## 0.86.0 (2026-08-29)

- **The global gestures work again** (T-0198). 0.85.0 asked Windows to notify
  the keyboard listener whenever a keyboard was plugged in or unplugged, and
  re-registered the listener whenever such a notification arrived — but
  registering is itself what produces those notifications, one per attached
  keyboard. Each re-registration therefore triggered the next: the listener
  thread spent every cycle on its own notifications and never got round to the
  keystrokes, so double-tap Ctrl (clips) and double-press Alt (screen
  annotation) did nothing at all, in a freshly started app, while every health
  indicator still read normal. The notification is not needed — the
  registration covers keyboards in general, not individual devices — so it is
  gone, and re-registration now runs behind a minimum interval so no future
  trigger can bring the pile-up back.
- **A dead keyboard listener now rebuilds itself** (T-0198). The 0.85.0
  recovery re-registered the Raw Input device and watched for silence — but
  all of that lived *inside* the listener thread, so a thread that had exited
  or a registration that had been removed outright stayed dead until the app
  was restarted, while the diagnostics panel kept claiming the listener was
  running. A separate watchdog thread now checks, every 30 seconds, that the
  listener thread is alive and that the keyboard usage is really still
  registered against the listener's own window — and rebuilds the listener
  when either check fails. Consumer panics no longer take the listener down,
  and every automatic rebuild is recorded for the diagnostics panel
  (**Auto rebuilds** with the reason).

## 0.85.0 (2026-08-29)

- **The global gestures recover on their own when Windows stops delivering
  keys** (T-0193). Screen annotation (double-press Alt) and the clips popup
  share one Raw Input registration, and that registration can silently stop
  delivering after a session lock, a remote-desktop reconnect, a fast user
  switch, a resume from sleep, or a display change — the symptom being a
  gesture that works until the machine has been in use for a while and comes
  back only after restarting the app. The listener now re-registers itself on
  each of those events, and a watchdog re-registers (with a backoff) after a
  long stretch with no keyboard input at all.
- **Settings → General → Input listener** shows whether keystrokes are still
  reaching the app — uptime, when the last key was seen, how often the
  listener has re-registered and why — and offers a **Restart listener**
  button that rebuilds the listener without restarting workhub. It also says
  when an app running as administrator is in the foreground, since Windows
  withholds every key from workhub in that case and no restart can help.
- **Turning a gesture off and on again now actually re-registers it.** When
  the other gesture feature was enabled the shared listener stayed alive, so
  the toggle left the broken registration untouched — the one recovery a user
  would try by hand did nothing.
- **The ink overlay no longer fails silently.** Activation re-creates the
  overlay window if it has been lost and re-asserts always-on-top, so another
  topmost window cannot leave the strokes invisible.
- **Music can be paused from any tab** (T-0195). The player keeps running when
  you leave the Music tab, which is the point of it — but stopping it meant
  going back there first. The nav bar now shows a play/pause button and the
  current track whenever something is loaded, and the track name takes you to
  the Music tab.

## 0.84.0 (2026-08-28)

- **Mindmaps take sticky notes** (T-0194). A node could already carry a note,
  but only as text that appeared on hover — there was no way to leave a remark
  *on* the map, where it can be read without hunting for it. A node now takes
  any number of stickies: add one from the side panel, drag it where it should
  sit, double-click to edit it, Delete to remove it.
- **A sticky's position is stored relative to its node**, which is the only
  coordinate anywhere in a mindmap note. The tree is still laid out from
  scratch every time it is drawn, so a sticky follows its node through a
  collapse, a re-parent or a rename, and holds its place while the map is
  panned and zoomed. Stickies take no part in the layout — they are notes laid
  over the map, not members of it — but they do count towards Fit and the
  exports, so one dropped off to the side is never cropped.
- **They can be hidden all at once** from the toolbar, for when the map has
  more remarks than room. The setting lives in the note (`stickies: hidden`)
  rather than in the app, so it travels with the map and an HTML or PNG export
  looks like what was on screen.
- **The file keeps a new optional `## Stickies` section**, between `## Nodes`
  and `## Memo`, as an ordinary bullet list
  (`- S-001 node:N-004 @96,24 #amber text`) that stays editable in Obsidian. A
  map with no stickies carries no such section at all, and the `mindmap-edit`
  skill can now write them.

## 0.83.0 (2026-08-28)

- **The Schedule and Mindmap tabs reopen the note you were last working on**
  (T-0191). Switching tabs already kept their state, but a restart dropped it:
  Schedule came back to an empty grid, and Mindmap only looked like it
  remembered, because it opened whichever file the scan happened to list first.
  Both now restore the open note and the project filter.
- **The Projects tab can rename a project and edit its description** (T-0192).
  The detail pane used to show the README title and the first prose paragraph
  as read-only; changing either meant opening the file in Obsidian. Name and
  description are now fields on that pane, saved into README.md frontmatter
  (`title:` / `description:`). The folder slug is left alone, because tasks
  name a project by slug in `project:` and renaming the folder would orphan
  them. An empty description falls back to the README excerpt, so projects
  that never set a blurb still summarise themselves the way they did.

## 0.82.0 (2026-08-27)

- **A new Projects tab shows what a vault project actually holds** (T-0190).
  The Schedule and Mindmap tabs both start from `projects/<slug>/`, but the
  project itself had no screen — there was no way to see a project's contents,
  create or retire one, or notice that the vault's layout conventions had
  quietly stopped being followed. The tab lists every project with its task
  count, when it was last touched, and a health badge, and shows the selected
  one's README summary, subfolder contents and findings side by side.
- **It reconciles rather than files.** The findings list reports missing
  required files (`README.md`, `prd.md`, `roadmap.md`, `links.md`,
  `_index.md`), documented folders that are absent, folders nobody documented,
  and task deliverable notes (`T-XXXX-…`) left in a project's root instead of
  its `deliverables/`. Tasks are reconciled too: a task's `project:` is free
  text, so any value no project folder answers to is listed under the projects
  with its task count — a typo used to orphan a task silently.
- **Projects and repositories are linked, not merged.** A project can name a
  registered repository with `repo:` in its `_index.md` (written from the
  detail pane, and the file is scaffolded if the project predates it). The link
  is stored rather than guessed, because the two do not share a naming scheme.
  The detail pane's buttons open the project's README in Obsidian and jump to
  the Tasks, Schedule, Mindmap and Repos tabs already scoped to it.
- **Every project picker follows the vault live.** A project created,
  archived or restored — in the Projects tab, in Obsidian, or by an agent —
  now reaches the Schedule and Mindmap pickers immediately instead of at the
  next app start. Archiving needs no separate exclusion: the folder moves out
  of `projects/`, so an archived project leaves the pickers on its own. A note
  left open when its project is archived is closed rather than kept pointing
  into `archive/projects/`.
- **Archiving replaces deleting.** A project moves to
  `archive/projects/<slug>/` and comes back from the same button. There is no
  delete: a project folder holds months of hand-written prose, and the same
  argument that made the mindmap delete a move-to-trash applies here with more
  force.

## 0.81.0 (2026-08-26)

- **A new Mindmap tab maps ideas the way the Schedule tab plans dates**
  (T-0188). Branching ideas had nowhere to live: a nested bullet list in
  Obsidian says the structure but never shows it, and reaching for a separate
  mindmapping app meant the result stopped being part of the vault. The tab
  draws one note as a mindmap — root in the middle, branches out to both sides,
  colour inherited down a branch — and edits it in place. **Tab** adds a child,
  **Enter** a sibling, **F2** renames, dragging a node moves its whole subtree,
  and the circle beside a node collapses it. Right-drag pans and the wheel
  zooms, as on the Schedule tab.
- **A mindmap is a plain nested bullet list in the vault**, at
  `projects/<project-slug>/mindmaps/<name>.md`, so the same map is editable in
  Obsidian, by an agent, and in the app at once. Node positions are never
  stored — the layout is computed every time the map is drawn — which is what
  keeps the file readable and diffable. Writes are guarded by the file's mtime,
  so an edit made elsewhere in the meantime is reported instead of overwritten.
- **The map copies out as mermaid**, or exports as a single self-contained HTML
  page or a 2x PNG, into the project's `attachments/`. Deleting a mindmap moves
  it to `_ai/memory/mindmap-trash/` rather than erasing it.
- **Fixes found in the first hands-on passes**: the tab now fills the window —
  its root took `flex-1` inside a non-flex wrapper, so it rendered as a ~30px
  strip with the map clipped out of view; clicking empty canvas no longer
  makes the map disappear (the side panel is now always part of the layout
  instead of being added and removed, which collapsed the canvas); the map
  fits the window when the tab is first opened and whenever it is resized;
  dragging a node shows a ghost that follows the pointer and snaps to a nearby
  drop target instead of demanding an exact hit; **Enter** on the centre node
  adds a branch rather than a second, stacked map; and holding **Enter** no
  longer produces a run of unnamed nodes, which are now discarded if their name
  box is abandoned.
- **Branches hold still while you edit.** The left/right split was recomputed
  from subtree sizes on every change, so branches swapped sides as nodes were
  added. Branches now alternate by position and can be pinned with a `^left` /
  `^right` flag, which the app writes whenever an action implies a side —
  **Enter** adds a branch on the same side as the one it was pressed on, and
  dragging a branch across the centre moves it there. The map also keeps its
  zoom: saving no longer re-frames the view.
- **Collapsing a branch no longer slides the whole map.** The layout was
  anchored on the top of the tallest side, so folding anything away changed
  that height and moved the root — and with it everything else — under a camera
  that had not moved. The map is now anchored on its root, and the camera
  absorbs whatever the collapsed node itself moved by, so the node you clicked
  stays under the pointer.
- **A width picker in the Mindmap tab** decides how wide the boxes are drawn:
  *Auto width* (each box to its own text, the default), *Even siblings* (the
  children of one parent share a width), or *Even by level* (a whole level
  shares one, lining the map up in columns). The choice is stored in the note
  as `node_width`, not in the app's settings — different maps want different
  answers, and an HTML or PNG export has to look like what was on screen.
- **The rename box is legible and grows with the text** — on the centre node it
  was white on white, and it stayed the width of the old name while typing.
- **Mindmaps can be edited with AI** in the same way schedules can: describe the
  change, press Ctrl+Enter, and undo the whole run with one button. Pick the
  agent and model under **⚙ Settings → Vault → Mindmap**.

## 0.80.0 (2026-08-26)

- **The voice indicator now appears next to the text cursor** (T-0187). While
  dictating, the little recording pill sat at the bottom of the screen (or
  wherever it had last been dragged), so the elapsed time and the live
  transcript preview were nowhere near the text being spoken into — checking
  either meant looking away from the writing. It now opens beside the text
  cursor of the app being dictated into, just under the line, flipping above
  it when there is no room below. Apps that report no text cursor fall back to
  the mouse pointer. To keep the old behaviour, set **⚙ Settings → Voice →
  Indicator position** to **Fixed**.

## 0.79.1 (2026-08-25)

- **The commit graph's maximize button no longer goes missing** (T-0186). Open a
  repository's graph from the **Repos** tab and the button that widens the sheet
  to the full window was sometimes simply not there. It was: the header packed
  the repository name, the branch, the branch picker and every action button
  into one row that could not shrink, so a long repository or branch name — or a
  narrow window — pushed the last button off the right edge. The header now
  shortens the names instead of the buttons, so the controls stay put whatever
  the repository is called.

## 0.79.0 (2026-08-25)

- **A YouTube playlist can be added to Music in one go** (T-0183). Songs had to
  be pasted in one URL at a time, which made a favourite playlist not worth
  moving over. Paste the playlist's URL now and the whole thing comes in: the
  form shows how many tracks are new and how many are already there, then
  fetches their titles. Nothing has to be set up for it — no API key to issue,
  no Google account to sign in to — because the ids come from the YouTube
  player the app already embeds. A URL that carries both a video and a playlist
  asks which one you meant. Playlists longer than 200 tracks come in truncated
  (the player's own ceiling, and the form says so), and mixes, liked videos and
  watch later cannot be read at all — they exist per viewer or per signed-in
  account, and the form explains that rather than failing quietly.
- **The Music track list scrolls on its own** (T-0184). With enough songs the
  whole tab used to scroll, pushing the player and the playlist tabs off the
  top just when a long list made them most useful. The list now takes the full
  height beside the player and scrolls inside itself, and the track that is
  playing is kept in view — worth having with shuffle on, where the current
  song would otherwise sit somewhere off-screen. Narrow windows, where there is
  no height to share between the two columns, still scroll the tab as a whole.
- **The stray scrollbar down the side of the window is gone** (T-0184). Every
  tab carried a second, near-useless scrollbar at the right edge: the app's
  frame was sized in a way the Windows WebView measures a few pixels short, so
  it always overhung its own window by a hair.

## 0.78.0 (2026-08-23)

- **Registering a repo now also lets OpenCode reach it** (T-0180). Adding a
  repository on the **Repos** tab already told Claude Code about it, through
  the vault's `.claude/project-context.json`. OpenCode sessions started in the
  vault knew nothing about it and asked for directory access every single time,
  so the allow rules had to be written into `opencode.json` by hand. They are
  now kept in sync with the registered repositories automatically. Rules you
  wrote yourself are never touched — a path you deliberately set to *ask* stays
  *ask*, and removing a repository from the app leaves its rule in place rather
  than silently revoking access you may still want. New vaults also start with
  a sensible command policy: commands run without prompting, except the
  destructive or outward-facing ones (`git push`, `rm -rf`, `npm publish`, …),
  which still ask first.
- productivity plugin 0.23.0: new `draft-deck` skill. Iterating a slide deck
  inside Claude Design is expensive — every round regenerates design nobody is
  judging yet. `draft-deck` builds a wireframe proof instead: one self-contained
  HTML file that steps through the slides, so slide order, length against the
  time budget, and whether a slide's text actually fits are settled before any
  design work starts. `prepare-proposal-deck` now goes through it.

## 0.77.0 (2026-08-22)

- **Vault projects can be created from the Schedule tab** (T-0178). A schedule
  lives inside a folder under the vault's `projects/`, but until now that
  folder could only be made by hand — a fresh vault offered an empty project
  dropdown and a permanently disabled **New** button, with no hint of what was
  missing. The project dropdown now ends in a **New project…** entry, and a
  vault with no projects shows a **Create your first project** guide in the
  middle of the tab instead of a dead end. The new folder is scaffolded from
  the bundled project template (README, prd, roadmap, …) with its
  placeholders filled in; the template's example notes are left out so the
  project starts clean.

## 0.76.0 (2026-08-21)

- **Schedule elements can be stacked in the order you choose** (T-0175). Which
  element sits on top used to be decided by its start date, so two milestones
  on the same day — or two overlapping bars — landed in an order nobody could
  change. The order is now the order of the lines in the note: **right-click an
  element → Move up / Move down**, or **Alt + ↑ / ↓** with it selected, swaps it
  with the nearest element it competes with. Milestones, notes, bars and arrows
  all follow the same rule, in the calendar, the timeline and the exported
  HTML. Elements that never overlap cannot be swapped, since nothing on screen
  would change.
- **Plan and Results are tabs in the task card** (T-0176). They used to open as
  a slide-over that covered the task you were reading about; now Description,
  Plan and Results share one pane and switch with a tab, with Plan and Results
  read-only as before (they are written in Obsidian and by agents). A section
  with nothing in it shows as a disabled tab rather than an empty panel.
- **Confirm mode, Git worktree and Blocked moved into Optional details**
  (T-0176). The first two do nothing for a task assigned to "me" and blocking
  is normally set from the board, so they no longer take up room in the middle
  of the card. Anything already set still opens the section on sight, and the
  section's summary line names it.

## 0.75.0 (2026-08-13)

- **Schedules can be renamed** (T-0157). The pencil next to the schedule picker
  renames the open note: the title in the app and the file name in the vault
  move together, so a plan that outgrew its working name does not have to be
  renamed twice — or recreated. An existing note is never overwritten (a
  clashing name gets the same ` 2` suffix a new schedule would), the AI undo
  snapshot follows the note to its new path, and an edit still waiting to be
  saved is written before the file moves. The button is disabled while an AI
  edit is running.

## 0.74.1 (2026-08-13)

- **The secretary agent is now off by default** (T-0158). Consulting it costs
  tokens on every question, which is not a cost a fresh install should pay
  unasked, so it is opt-in: turn it on in **⚙ Settings → General → Consult the
  secretary before asking me**. A setting you have already saved is kept as it
  is — only machines with no value stored are affected. The hooks and the
  OpenCode plugin now require the flag to be explicitly on, so the feature can
  no longer run behind a Settings toggle that reads "off".

## 0.74.0 (2026-08-12)

- **The secretary agent now works in OpenCode too** (T-0155). OpenCode has no
  question tool to intercept, so the vault's new
  `.opencode/plugins/secretary-plugin.ts` supplies the sanctioned one instead:
  the agent calls `ask_owner`, which refuses until the secretary has been
  consulted and otherwise files the question into `_ai/comms/` — the same
  files, ids and format Claude Code sessions produce. The same
  `secretary_enabled` switch turns both off.
- `sync-claude-skills` now carries plugin **agents** into `.opencode/agent/`,
  rewritten into OpenCode's frontmatter, so an agent definition lives in one
  place and reaches both CLIs. Alongside the secretary this also makes the
  engineering plugin's `code-explore` / `implementer` / `heavy-implementer` /
  `test-runner` available in OpenCode for the first time. Run
  `/sync-claude-skills` in the vault to pick them up.

## 0.73.0 (2026-08-12)

- **Secretary agent** (T-0154): agents now consult a `secretary` subagent
  before interrupting you with a decision. It answers from your own policy in
  `knowledge/profile/decision-policy.md` — seeded by the vault template — and
  logs what it decides to `_ai/logs/decisions.md` so you can audit it. What it
  cannot decide is filed as a question in `_ai/comms/` and the task is marked
  blocked, so the agent stops waiting on a terminal you are not watching and
  you answer in Obsidian when it suits you. **⚙ Settings → General → Consult
  the secretary before asking me** turns the whole mechanism off; with it off
  nothing is injected or consulted, so it costs no tokens. See the **Help** tab
  for the full flow. Run the vault template sync to pick up the policy note.
- Fixed: `task-cli` silently dropped frontmatter keys it does not manage —
  `confirm`, `worktree` and the `blocked*` trio were erased from a task file
  every time an agent started, updated or reported that task. Unknown keys are
  now carried through untouched, and `update` gained
  `--blocked true|false` / `--blocked-note` so agents stop hand-editing them.

## 0.72.1 (2026-08-10)

- **Project link collection** (T-0143): the project template now ships a
  `links.md` for a project's external links — repository, environments,
  dashboards, design files and references — so they live in one predictable
  place instead of growing inside `README.md`. The README keeps only the two
  or three links opened daily and points at `links.md` for the rest. Run the
  vault template sync to pick it up in an existing vault.
- Fixed: the **Alt double-press** that starts screen annotation (ink) could
  stop responding (T-0144). A recent Alt shortcut (Alt+Tab, Alt+F4) or a
  long-held Alt left the gesture armed, so the *next* attempt's first press
  silently activated and tore the overlay down again, leaving the second
  press with nothing to do. The gesture now only arms on a bare, short tap
  with no other key involved, and recovers on its own if a release is ever
  lost (session lock, an elevated window stealing focus).

## 0.72.0 (2026-08-09)

- **Commit graph fetches on open** (T-0141): opening a repository's commit
  graph now runs `git fetch --prune` in the background, so remote branches and
  tags are current without pressing **Fetch** first. The local log is drawn
  immediately and the graph refreshes once the fetch returns, so nothing waits
  on the network. A repository is auto-fetched at most once a minute, and a
  fetch that cannot run (no remote, offline, credentials needed) leaves a
  single quiet line in the status bar instead of an error.

## 0.71.1 (2026-08-09)

- Fixed: a repository added in the **Repos** tab did not show up in a task's
  **Project** dropdown until the app was restarted. Adding a repo saved it
  without telling the Tasks view, which kept the project list it had loaded
  at startup. Repo add/remove/rename now refreshes that list right away.

## 0.71.0 (2026-08-07)

- **Git graph commit rows** (T-0130): the relative "12h ago" timestamp is
  replaced with an absolute date — old commits age into a meaningless
  "254d ago" with no way to tell when they actually happened. The row now
  shows `MM-DD HH:mm` for commits from this year and `YYYY-MM-DD` for older
  ones; hovering still shows the full timestamp and the relative time. The
  short commit hash is now shown next to the author too, for quick
  cross-referencing against the log or a diff.

## 0.70.1 (2026-08-07)

- The **Clips** picker and the **quick capture** window now open next to the
  mouse pointer instead of wherever they were last left. Both are invoked from
  inside another app, so the eye is already at the cursor; a window that
  reopens somewhere else costs a search every time. They stay clear of the
  screen edges and the taskbar. Their size is still remembered — their
  position deliberately is not.
- Fixed: dragging the Clips picker by its header closed it. Entering the
  Windows window-move loop blurs the webview, and the picker took that as
  "the user clicked away". It now checks whether it is still the foreground
  window before believing a blur.

## 0.70.0 (2026-08-07)

- **Clips** (T-0122): the snippets you retype all day — addresses, boilerplate
  replies, commands — pasted into any app without leaving the keyboard.
  Double-tap **Ctrl** anywhere in Windows, pick from the list, and the text
  lands in whatever you were typing in. Same idea as clibor, built into
  workhub.
- The gesture is a *bare* double tap, which is what makes Ctrl usable as a
  trigger at all: a tap that is part of a shortcut — Ctrl+C, Ctrl+V, anything
  held down — never opens the picker. It can be switched to double-tap Shift,
  or turned off, in the new **Clips** tab. Alt is not offered; screen
  annotation owns it.
- The picker opens over what you were doing: type to filter, arrow keys to
  move, **Enter** to paste, **Ctrl+1..9** to grab one straight away, **Esc** or
  a click elsewhere to close. Focus goes back to the app you came from before
  the paste, and your previous clipboard content is put back afterwards. If
  Windows refuses to hand focus back, the snippet is left on the clipboard
  rather than lost.
- The list lives in the **Clips** tab, next to Voice: add, edit, drag to
  reorder, delete. A snippet with no label shows its first line. Stored in
  `~/.workhub/clips.json`.

## 0.69.0 (2026-08-07)

- **Blocked tasks** (T-0124): a task that is waiting on someone else — a reply,
  a review, a delivery — can now be marked **Blocked** with a one-line note of
  what it is waiting on. It is deliberately not a new column: the task keeps
  its status, because a block can happen in any of them, and what a task is
  waiting on is a different question from what stage it is at. The card and the
  list row carry the reason itself, so what is holding a task up is readable
  without opening it.
- Blocking is a right-click away — **Mark as blocked…** asks the one question
  that matters and nothing else, dating the wait from today; **Unblock** clears
  it. The reason on the card is also a button, which is the shortest way to
  change it. The task editor still holds the full set, including the date, for
  the times a block started before you noticed it.
- A blocked task wears a 🛑 in front of its title, which is what you see before
  reading anything. The rest of the marker stays grey — how long it has waited
  and what for — because colour on a card now means something else.
- **Priority tints the card**, not just its badge. It is centred on the default
  rather than stacked upwards: `medium` is the plain background, `low` sinks
  slightly into grey, `high` lifts into red. Tinting `medium` too would colour
  most of the board — it is what a task gets when nobody chose — and a colour
  that is everywhere says nothing. Done and archived tasks are never tinted:
  the one thing needing no attention should not be the loudest thing on screen.
- The two are deliberately different channels. Urgency is colour; being stuck
  is a glyph. When they were both amber and red, the blocked badge and the
  priority badge sat side by side reading as variants of each other.
- A block that has gone unchased for a week surfaces in the toolbar, which
  counts what is waiting across the whole board: one signal in one place,
  rather than a warning on every card you cannot act on. Clicking the counter
  narrows the board to those tasks.
- A **Blocked** filter in the toolbar shows only what is waiting — or hides it,
  to leave what can actually be worked on today.
- The three new frontmatter keys (`blocked`, `blocked_note`, `blocked_since`)
  are written only while a task is blocked, so files that never use them are
  untouched.

## 0.68.0 (2026-08-02)

- **Long-range planning on the Schedule tab** (T-0111): the tab now draws a
  schedule note two ways, switched in its toolbar. **Calendar** is the existing
  continuous week grid, for deciding which days work goes on. **Timeline** is
  the long-range reading of the same note — months across the top, phases as
  bands running left to right, milestones as diamonds on the line — which is
  the shape a quarter or a year is actually drawn in, and which the week grid
  turns into a wall of rows. It is one note either way: the elements, the
  non-working days, the AI editing and the HTML export are shared, so a phase
  moved on the timeline is the same line of Markdown moved on the calendar.
  Switching to Timeline widens a short window to about six months, and
  **3m / 6m / 1y** set it directly.
- **Sprint numbering** (T-0111): a note can declare a cadence — the day sprint 1
  starts and its length in weeks — and the timeline numbers its header `S1`,
  `S2`, … with a boundary line at each sprint start. Set it from the
  **Sprints** button, or by hand as `sprint_start` / `sprint_weeks` in the
  note's frontmatter. It lives on the note rather than in app settings so two
  plans of the same project can compare different cadences. Sprints are a
  reading of the calendar only: nothing rounds a date to a boundary.
- Timeline gestures match the calendar's — drag to move, drag an edge to
  resize, sweep to pick a period, right-click to add — with **Shift** while
  dragging snapping to whole weeks, which is the unit a long-range plan is
  usually adjusted in.
- **HTML output follows the view**: exporting from the timeline produces the
  timeline, still as a single self-contained file that prints to A4 landscape.
- **Right-drag moves the displayed range** on both Schedule views — grab the
  plan and pull, instead of reaching for a modified wheel. The calendar pans
  up and down a week at a time (its weekday columns must not shift); the
  timeline pans left and right, following the pointer day for day. A
  right-click that does not travel still opens the usual menu, so the gesture
  and the menu stay out of each other's way.
- Fixed: **New** on the Schedule tab was dead whenever the project dropdown was
  on "All projects", even with a schedule open — although an open schedule
  names its project perfectly well. It now creates the new note alongside the
  open one, and says which project that is.
- Fixed: the Schedule toolbar's date pickers claimed the full width of the row,
  so with enough controls on it the range and the buttons after it were drawn
  on top of each other. The pickers now have a fixed width, the groups wrap
  onto a second line instead of colliding, and the ✕ that cleared a date is
  gone from the two pickers that ignored an empty value anyway.

## 0.67.0 (2026-07-31)

- **Recurring tasks** (T-0110): work that comes back every day, week or month
  no longer has to be typed onto the board by hand. The **Recurring** button on
  the Tasks tab holds rules — a task template plus its schedule (daily every N
  days, weekly on chosen weekdays, or monthly on a day clamped to short months,
  at a time of day) — and the app creates the task when a rule comes due. The
  rules sit next to the board rather than in Settings because they are task
  content, not an app preference. The schedule is
  local wall-clock time, and rules are re-checked at startup and every few
  minutes, so a machine booted at 10:00 still gets its 09:00 task; only the
  latest missed occurrence is created, so a week with the app closed produces
  one task rather than seven. **Skip while the last one is still open** leaves
  the occurrence alone while an earlier task from the same rule is unfinished,
  which is what keeps a daily rule from stacking up copies of work you have not
  got to yet. Generated tasks carry a `recurring/<rule-id>` tag, which is how
  the app recognizes its own.

## 0.66.1 (2026-07-29)

- **Reordered the top tab bar** (T-0106): Tasks, Repos, Schedule, Inbox,
  Music, Timer, Voice, Help.

## 0.66.0 (2026-07-28)

- **The notes waiting in `inbox/` are finally visible** (T-0104). The vault's
  `inbox/` folder could only be read in Obsidian, so notes dropped there to
  file later just accumulated unseen — and when a vault-tidy run could not
  decide where one belonged, the destination it proposed was written to a file
  nothing ever displayed. A new **Inbox** tab lists those notes with their age
  and previews them, flags the ones old enough for tidy to act on, and shows
  the parked proposal and its reason beneath the note it belongs to. Filing is
  still done in Obsidian (a button jumps there); acting on a proposal from
  inside workhub comes later. The listing applies exactly the rules tidy uses
  — `README.md` and the configured Exclude folders are left out — because both
  now read the folder through the same code.

## 0.65.1 (2026-07-28)

- **Fixed:** the quick-capture window's Save to inbox button disappeared
  behind a long description (T-0102). The description field grew with its
  content and had no floor on its wrapper, so enough newlines pushed the
  footer out of the window, where it was silently clipped instead of
  scrolled. The field now fills the remaining space and scrolls internally,
  and the window also carries a minimum size so a manual resize can't hide
  the button either.

## 0.65.0 (2026-07-27)

- **The schedule's HTML export reads as a calendar** (T-0099). Week rows used
  to be only as tall as whatever they held, so the grid's rhythm changed from
  week to week and a row with a bar towered over an empty one. Every day cell
  now gets the same minimum height, the seven columns are separated by rules,
  and a non-working day is shaded over its whole cell instead of behind its
  date alone — the same treatment the on-screen grid already gave them. Bars
  and milestones keep exactly the geometry the layout computes; only the space
  around them changed. Taller rows mean fewer weeks per printed page, which is
  the trade the readability is worth.
- **Fixed:** editing an element in the schedule's side panel could revert a
  change just made by dragging it on the grid (T-0101). The side panel and the
  grid each kept their own copy of the selected element; a drag updated the
  note but not the panel's copy, so the panel's next edit — a title, a color, a
  kind — wrote the stale dates back over the note. The panel now reads the
  selected element straight out of the note instead of keeping a copy, so a
  grid gesture and a panel edit can no longer disagree about it.

## 0.64.0 (2026-07-25)

- **The schedule's side panel is resizable** (T-0096). Drag the divider between
  the calendar and the editor/AI column to give either one more room; the width
  holds for the session. The panel still never resizes itself — that was the
  point of the fixed width, since the calendar's elements are positioned in
  percentages of its width and used to jump the moment an element was selected.
  A width you dragged yourself is a different matter.

## 0.63.0 (2026-07-25)

- **The schedule says where today is** (T-0096). Today's date is drawn as a
  filled pill in its day cell — one marker in its own visual channel, so it
  stays readable next to non-working shading and a range selection. A **Today**
  button next to the date range scrolls to it, and moves the range onto today
  when today is outside the window entirely. The HTML export marks it too, as
  an outlined pill that survives black-and-white printing.
- **Change the displayed range with the wheel** (T-0096). Over the calendar,
  `Shift` + wheel moves the range a week at a time and `Ctrl` + wheel grows or
  shrinks it (one week to a year, anchored at the start so nothing on screen
  jumps). A plain wheel still scrolls as before. The range is view state, so
  none of this touches the note.

## 0.62.0 (2026-07-25)

- **A weaker kind of period on the schedule: `arrow`** (T-0096). A bar states
  that a period is settled, which makes it the wrong shape for a span you are
  only guessing at — a vendor lead time, a buffer, work running alongside.
  The Schedule tab gains a fourth element kind for exactly that: an `arrow`
  covers a date range like a bar and drags, resizes and links to a task the
  same way, but it is drawn as a thin double-headed line instead of a filled
  band, so a plan shows at a glance which periods are committed and which are
  estimates. Add one from a day's right-click menu, or switch an existing
  element's kind in the edit panel. Arrows share the bar lanes, so they never
  overlap a bar, and they reach the HTML export as the same hairline.
- Tab order is now **Tasks → Repos → Schedule**, putting the two
  repository-facing views next to each other.

## 0.61.0 (2026-07-25)

- **A common prompt for every agent session, kept in the vault** (T-0093,
  T-0094). The vault template now ships the ground rules that used to be
  re-explained in each conversation:
  - `CLAUDE.md` gains a **Working agreement** section — plan before building
    and reuse what exists, ask and push back instead of agreeing silently,
    record decisions and rejected options without being asked, and confirm
    before anything irreversible or outward-facing. Existing vaults pick it up
    on the next template sync.
  - `knowledge/profile/about-me.md` is a new skeleton note for who the vault
    owner is: background, current work, agent preferences, and where the rest
    of their context lives. Agents read it instead of asking the owner to
    restate their situation every session. It is seeded once and never
    overwritten by a template sync, so it is safe to edit.
  - `vault-init` walks through both during setup and offers to draft the
    profile note from what is already known about the user.

## 0.60.0 (2026-07-25)

- **Send a task to Claude Desktop in one click** (T-0095). AI task cards, list
  rows, and the task editor gain a third action next to *Launch agent* and
  *Copy prompt*: it opens Claude Desktop on a new session with the task's
  prompt already filled in, replacing the copy-then-paste round trip.
  - **⚙ Settings → Commands → Send to Claude Desktop** picks what opens.
    *Code session* (the default) starts a Claude Code session with the vault as
    its folder, so the prompt behaves exactly as it does in a terminal — same
    instructions, same skills (`task-start`, `task-report`), same working
    directory. *Chat* opens a plain chat with the task's Description instead;
    it has no skills or vault access, so it is for talking a task over rather
    than working it.
  - Claude Desktop asks you to confirm the folder the first time a session
    opens with one; that confirmation is part of its own link handling.
  - The task editor's *Plan* and *Results* buttons now share one menu, which
    frees the header width the new button needs and stops the dialog title from
    wrapping onto a second line.

## 0.59.0 (2026-07-24)

- **New Schedule tab for planning project dates** (T-0088..T-0092). A
  workspace for *deciding* dates rather than recording them: weeks run
  continuously down the page instead of being cut into months, so a plan
  spanning two months stays readable in one piece. Weeks start on Sunday,
  matching the paper and Miro calendars this replaces.
  - Schedules are plain Markdown at
    `projects/<project-slug>/schedules/<name>.md`, editable in Obsidian at the
    same time. External edits appear in the app immediately; a save that would
    overwrite someone else's change is refused and the note reloads instead.
  - **Direct manipulation.** Drag an element in any direction to move it —
    straight down is a week, since a drag is measured in days rather than
    horizontal pixels — and drag its edge to stretch it. What you see mid-drag
    is the actual pending state, so a bar crossing a week boundary splits
    exactly as it will once released.
  - **Right-click a day to add** a bar, milestone or note; sweep a range first
    and the bar covers it. The sweep also reports the range's calendar and
    working day counts, and every bar shows the working days it covers.
  - **Non-working days** are shaded and carry a small ✕ beside the date, so
    they stay distinguishable from a selection (which is outlined rather than
    tinted). Toggle one from the day's right-click menu. Weekends are governed
    by the note's `weekly:` line; clearing one day inside a multi-day entry
    splits that entry rather than cancelling all of it.
  - **Notes are day comments**, like a cell comment in Excel: a corner triangle
    with the text on hover, rather than a line competing for space with the
    elements that actually occupy the day.
  - **Any element can carry extra lines of text** (the `Details` box), stored
    as indented continuation lines under the element in the file. A note shows
    them on hover; a bar or milestone shows them in its tooltip; the HTML
    export lists them with the note.
  - **Undo and keyboard editing.** `Ctrl+Z` / `Ctrl+Shift+Z` cover every
    on-screen edit (drag, resize, create, delete).
  - The element editor and the AI box share **one fixed-width side panel**, so
    selecting an element no longer resizes the calendar — bars are positioned
    in percentages of the week's width, which made the whole grid jump under
    the pointer. A toolbar button hides the panel for a full-width calendar. With an element selected, the arrow keys nudge it a day,
    `Shift` + arrows resize a bar, `Delete` removes it, `Esc` deselects.
  - Tasks with a `due` date in the same project show as chips on the calendar,
    and dragging one updates the real task. Elements can link to a task with
    `task:<id>` and show its status.
  - **HTML output** writes a single self-contained file (default: the
    project's `attachments/`) that opens anywhere and prints to A4 landscape
    for PDF hand-off. Note text is listed in its footer, since a printed page
    has no hover.
  - **AI editing**: describe a change in plain language and a headless agent
    applies it through the new `schedule-edit` skill, rewriting only the
    affected lines. The calendar locks while it runs, and one press restores
    the note to how it was just before.
  - New settings under **Vault → Schedule**: agent, model (picked from the
    selected agent's catalog, same as vault tidy), confirm-first mode, a
    default export folder, and a **Calendar language** (English or Japanese
    weekday/month labels, on screen and in exported HTML — display only, a
    schedule note never stores localized text).
  - The project picker lists every folder under the vault's `projects/`, so a
    project with no schedule yet can still have its first one created.

## 0.58.1 (2026-07-23)

- **Long-term memory setup no longer needs a C/C++ toolchain** (T-0086): the
  memory engine now uses the WebAssembly SQLite build instead of a native
  binding, so `/memory-setup` never falls back to compiling from source and
  never asks for the Visual Studio C++ desktop workload. The Help section for
  long-term memory states this explicitly. Databases created by the previous
  engine are converted out of WAL mode automatically on first use.

## 0.58.0 (2026-07-23)

- **Automatic vault tidy writes its review task in the configured task
  language** (T-0085): the unattended tidy prompt now carries the **Task file
  language** setting, so the title and `## Description` of the `#tidy-review`
  task it creates or updates are written in that language instead of always in
  English. The scope stops there — frontmatter values, folder and file naming
  conventions, `_ai/memory/tidy-pending.json`, and the `_ai/logs/kb-log.md`
  entries stay in English.

## 0.57.0 (2026-07-23)

- **Vault template conflicts can be resolved by replacing the file** (T-0084):
  a **conflict** in the template update dialog is no longer forced through a
  `<name>.new` side file. Each conflicting file now offers two resolutions —
  **Keep mine (write .new)** (the default, unchanged behavior) or **Replace
  with template**, which overwrites the vault's copy in place and advances the
  recorded baseline so the file stops reporting a conflict on every later
  check.
- **Diff preview in the template update dialog**: **Show diff** on any pending
  file renders the unified diff between the vault's current copy and the
  incoming template content, so an overwrite is an informed choice rather than
  a blind one.

## 0.56.2 (2026-07-23)

- **Fix:** the project folder scaffold added in 0.56.1 introduced note types
  (`project-readme`, `prd`, `roadmap`, `spec`, `backlog`, `index`) not covered
  by the `type` enum documented in `vault-template/.claude/rules/notes.md`;
  extended the enum to match. Run `vault-init`/vault template sync to pick it
  up in existing vaults. No app behavior change.

## 0.56.1 (2026-07-23)

- **Standard project folder scaffold in the vault template**: `vault-template/`
  now ships `templates/project/` (README entry point, `prd.md`, `roadmap.md`,
  `specs/`, `backlog/` with an Obsidian Base view, `research/`, `dev-notes/`,
  `deliverables/`, `attachments/`, `_index.md`) plus documentation of the
  layout and the backlog-vs-tasks flow in `CLAUDE.md` and a new
  `.claude/rules/projects.md`. Run `vault-init`/vault template sync to pick it
  up in existing vaults. No app behavior change.

## 0.56.0 (2026-07-21)

- **Vault tidy runs are always resumable** (T-0082): the agent session id is
  now assigned before the run starts instead of being read out of the finished
  run's output, so a run that is killed, stalls, or is cut short by quitting
  the app can still be picked up. The id is persisted with the run record
  (surviving an app restart), shown next to the run status with a copy button,
  and written into the run log under `_ai/logs/tidy/` together with a
  ready-to-paste `claude --resume` command. **Resume session** is available
  whenever an id is known, not only after a failure.
- **Changed:** vault tidy now runs with the same auto-approve permission mode
  as a task-card agent launch (`--permission-mode auto` for Claude Code,
  `--auto` for OpenCode) instead of bypassing permission checks entirely. An
  unattended run no longer has more authority over the vault than an
  interactive one; anything it is not allowed to do is skipped, and the run can
  be finished by hand via Resume session. OpenCode tidy runs previously had no
  auto-approve flag at all and could sit waiting for a confirmation.

## 0.55.0 (2026-07-21)

- **Help screen navigation** (T-0080): the Help tab now opens with every
  section collapsed, so the headers act as a table of contents. A contents row
  of section chips sits under the title — clicking one opens that section and
  scrolls to it — and an **Expand all** / **Collapse all** button next to
  **Copy all** toggles the whole guide at once. The guide's wording is
  unchanged.
- **Fixed:** copying a task's prompt from the task editor now closes the editor
  (T-0081). The dialog saves the draft when it is dismissed, so leaving it open
  while an agent worked the copied prompt could overwrite the status the agent
  had set. **Copy prompt** now flushes the pending autosave, copies, and closes
  without the save-on-close — the same handling **Launch agent** already had.

## 0.54.1 (2026-07-20)

- **Fixed:** the window no longer shows a blank white page while the frontend
  loads (T-0079). `index.html` now carries an inline dark background and a
  small loading spinner that need no external CSS or JS, so they apply on the
  first paint; `main.tsx` fades them out once React has mounted. The spinner
  is held back for 200 ms, so a fast start shows no spinner at all. Most
  visible under `npm run tauri:dev`, where Vite serves modules unbundled and
  the gap before React mounts is several seconds.
- **Fixed:** the Settings dialog's scroll area now ends with bottom padding, so
  the last section of a long tab (Commands, Vault) is no longer flush against
  the bottom edge when scrolled all the way down.

## 0.54.0 (2026-07-20)

- **Custom prompt** (T-0078): **Settings → Commands** gains a free-form field
  whose text is appended to the end of every agent prompt — both when
  launching an agent and when using **Copy prompt**. Use it for standing
  instructions that apply to all tasks (e.g. "Respond to me in Japanese");
  task-specific instructions still belong in the task's Description. Line
  breaks are collapsed into spaces so the prompt survives being quoted into a
  one-line command. Empty by default, so existing setups are unchanged.
- **Settings → General** is now grouped consistently: *Startup checks* (app
  updates, vault template updates, long-term memory setup notice),
  *Long-term memory* (per-agent toggles), and *Features* (screen annotation,
  quick capture). Previously only the memory box was framed while the other
  checkboxes sat loose around it.

## 0.53.2 (2026-07-20)

- New application icon (T-0076). The window, taskbar and executable icons now
  use the ice-crystal artwork in place of the previous purple "W" mark. The
  full `src-tauri/icons/` set (Windows, Store, iOS, Android) was regenerated
  from the new source with `tauri icon`.

## 0.53.1 (2026-07-20)

- **Fixed:** `inject-target-rules-plugin` and `inject-extended-rules-plugin`
  in the OpenCode vault template now inject a touched target repo's
  `CLAUDE.md` / `.claude/rules` guidance in the SAME turn a file is read or
  edited, instead of one user turn late (T-0073). The rule text is appended
  to the tool result (`tool.execute.after`) rather than queued for the next
  system-prompt assembly.

## 0.52.3 (2026-07-20)

- OpenCode plugin logs are now written to `vault-template/.opencode/plugins/logs/`
  and ignored by `.gitignore`, so new log files no longer appear as untracked
  changes (T-0069).

## 0.52.2 (2026-07-20)

- Grouped the long-term memory settings (setup notification, per-agent
  Claude Code / OpenCode toggles) into a single labeled box in **Settings →
  General**, matching the existing "App update" section — they had been
  three loose checkboxes crowding the tab since 0.52.0.

## 0.52.1 (2026-07-20)

- **Fixed:** Repositories removed via "Remove from Workhub" no longer
  reappear after restarting the app (T-0068). The frontend was issuing two
  overlapping saves, and the second one used stale config state that wrote
  the pre-removal project list back to disk.

## 0.52.0 (2026-07-20)

- **Long-term memory for AI agents (T-0060).** The workhub plugin now ships a
  local memory engine: every agent session's Q&A pairs are saved into
  `<vault>/_ai/memory/memory.db` (Stop hook), and new sessions receive a time
  summary plus past conversations relevant to the current prompt via hybrid
  FTS5 + vector search (UserPromptSubmit hook). Fully local — SQLite +
  sqlite-vec + an ONNX embedding model (Ruri v3), no cloud, no LLM. Setup is
  the one-time `/memory-setup` skill; `/memory-recall` searches on demand.
- OpenCode sessions get the same memory via the vault's
  `.opencode/plugins/memory-plugin.ts` (context injection on each message,
  capture on session idle), backed by the identical engine and database.
- The app now checks on startup whether the memory engine is set up on this
  machine and shows a banner pointing at `/memory-setup` when it is not.
  Disable the notice in **Settings → General** (`check_memory_setup`), and
  toggle the feature per agent with the new **Long-term memory in Claude
  Code / OpenCode sessions** settings (`memory_claude_code`,
  `memory_opencode`).
- New Help section: **Long-term memory for AI agents**.

## 0.51.0 (2026-07-19)

- **Voice input transcription is much faster.**
  - whisper.cpp now builds with the Vulkan GPU backend: transcription runs
    on the GPU when one is available (NVIDIA/AMD/Intel) and falls back to
    CPU automatically otherwise. Building from source now requires the
    Vulkan SDK (`VULKAN_SDK` env var).
  - CPU decoding uses up to 8 threads instead of whisper.cpp's default cap
    of 4.
  - Two quantized models were added to the catalog: `small-q5_1` (~182 MB,
    near-`small` accuracy at a fraction of the size and decode time) and
    `large-v3-turbo-q5_0` (~547 MB, the most accurate option and fast on a
    GPU).
  - The model is preloaded in the background as soon as recording starts,
    so the first transcribed chunk no longer waits behind a multi-second
    model load.
  - Sub-second audio chunks are padded with silence before decoding, which
    whisper otherwise handles poorly.

## 0.50.0 (2026-07-19)

- **Fixed a vault template sync bug that could silently overwrite
  user-edited files with the template's empty placeholders — including
  `.claude/project-context.json` (a user's registered repositories),
  `projects/_index.md`, and `archive/_index.md`.** The 3-way compare that
  decides whether a template update is safe to auto-apply relies on a
  "baseline" recorded in `_ai/template-manifest.json`: the content that was
  last known to match the template. Initializing a vault used to record
  *whatever was already on disk* as that baseline for a pre-existing file —
  even if the user had customized it. On the next check, the user's own
  content then looked identical to the baseline, so a later upstream
  template change was misclassified as a clean, safe overwrite (`Updatable`)
  instead of a `Conflict`, and the customized file was silently replaced.
  This affected any hand-edited file that wasn't already excluded from
  tracking, not just `project-context.json`.
  - `init_from` no longer records a baseline for a pre-existing file unless
    its on-disk content is confirmed to already match the template; a
    diverging file now correctly falls through to a `Conflict` report
    instead.
  - The list of files that are seeded once and never diffed/overwritten
    again (previously a hardcoded `INITIAL_ONLY_PATHS` list covering only
    `home.md`, `tasks/_index.md`, `knowledge/_index.md`) is now a
    data-driven `.template-policy.json` at the template root, and now also
    covers `.claude/project-context.json`, `.claude/settings.json`,
    `projects/_index.md`, and `archive/_index.md` — the files most likely to
    diverge per-vault. If that policy file is ever missing or unparseable,
    every template file is treated as seed-only (the safe direction — never
    overwrite) and the app logs why.
  - Manifests written by 0.49.0 or earlier cannot be trusted (they may carry
    exactly the baseline bug described above), so they are now detected via
    a new `schema_version` field and have their recorded baselines discarded
    on load. Any file that has actually diverged from the template will
    report `Conflict` on the next check instead of silently reapplying the
    old, unsafe classification; a single review clears it back to normal.
  - If you were affected before this fix, your vault's lost content is not
    recovered automatically — restore it by hand (e.g. from git history or a
    backup) if needed.

## 0.49.0 (2026-07-19)

- **Fixed Settings silently failing to save, sometimes permanently.** Two
  independent bugs compounded on at least one machine: the "Check for vault
  template updates on startup" setting added in 0.47.0 existed only in the
  frontend's type definitions, not in the Rust struct that actually gets
  saved — serde quietly drops unknown fields, so the checkbox always reverted
  after a restart. Separately, every write to `config.json` swallowed its own
  errors, so when something on disk blocked the write (folder-shielding
  antivirus software is the leading suspect), the Settings dialog still
  reported success and nothing ever reached disk — for over a week, in the
  case that surfaced this.
  - The Rust and TypeScript `Settings` types are now compared by an
    automated test on every build, so a field added to one side and
    forgotten on the other fails the build instead of failing silently at
    runtime.
  - A failed save is no longer silently discarded: it now surfaces as an
    error in the Settings dialog, and the dialog stays open (instead of
    closing on a save that didn't actually happen) so you can retry.
  - Settings, voice history, and downloaded voice models now live under
    `~/.workhub/` instead of `%APPDATA%\workhub\`, matching where task
    worktree workspaces were already stored for the same reason — the old
    `AppData\Roaming` location has been observed to silently reject writes
    under some antivirus configurations, while a plain dot-folder under the
    user's home directory does not. Existing installs are migrated
    automatically on first launch; the old location is left in place, never
    deleted.

## 0.48.0 (2026-07-19)

- **Fixed self-update failing permanently once a stale instance locked the
  update's "previous version" file.** Closing the main window used to leave
  workhub running in the background (the hidden quick-capture and voice
  windows kept it alive), so instances quietly accumulated across restarts.
  When an update later renamed one of those still-running exes aside, the
  file stayed locked forever — and because the app silently ignored the
  failure to remove a leftover from an even earlier update, every subsequent
  update attempt failed with "cannot move current exe aside: os error 5"
  until someone found and killed the stray processes by hand.
  - Closing the main window now quits the app immediately (there is no tray
    icon to keep it reachable otherwise); the hidden quick-capture/voice
    windows no longer keep it alive after that. As a side effect, their
    global hotkeys stop working once the app is closed — noted in the Help
    tab.
  - A second launch now focuses the existing window and exits instead of
    starting a duplicate instance (`tauri-plugin-single-instance`).
  - If the update's aside file is still locked by an old instance, it now
    falls back to a unique name (`workhub.exe.old-<timestamp>`) instead of
    failing outright, and the app sweeps up every leftover `.old`/`.new` file
    it can reach on startup. Failures now name the exact file involved and,
    for a lock-related error, suggest closing other running copies.

## 0.47.0 (2026-07-19)

- **The vault template now stays in sync with the app.** `vault-template/` is
  embedded in the binary at build time, so an installed copy no longer needs a
  checkout of this repo to initialize or update a vault — the template version
  is simply the app version.
  - On startup the app compares the vault against the embedded template and
    shows a banner when files are out of date. "Review" opens a per-file list;
    you choose what to apply.
  - Drift is tracked in `_ai/template-manifest.json` (a SHA-256 per file), which
    makes the comparison three-way: files you never touched update cleanly,
    files you edited are reported as conflicts and are never overwritten — the
    new version is written beside them as `<name>.new` instead.
  - New setting "Check for vault template updates on startup" (on by default).
  - This replaces the old HTML-comment marker scheme, which could not update a
    file once its marker version advanced, could not cover JSON files, and did
    not work outside a dev checkout. The marker lines are gone from the
    template. Existing vaults have no manifest yet, so any file whose content
    already differs from the template is reported as a conflict on the first
    check — review those once and the baseline is recorded from then on.

## 0.46.0 (2026-07-19)

- **Vault tidy deferred items now become a review task** instead of dying in
  the log. When an unattended run can't file an inbox note safely (a new
  folder, a rename, or unclear classification would be needed), the kb-ingest
  skill records it in `_ai/memory/tidy-pending.json` and creates-or-updates a
  single `#tidy-review` task on the board carrying a proposed plan per file —
  the human edits the proposals, then assigns the task to an agent to execute
  them.
  - The tidy pre-check in the app now reads `tidy-pending.json` and stops
    counting deferred files as "work", so a note waiting on human review no
    longer relaunches the agent every interval (it becomes eligible again as
    soon as the user edits it).
  - The Help tab's Vault tidy section documents the new review flow.
- workhub plugin 0.12.0: kb-ingest unattended review-task flow +
  `kb-log.md` yearly rotation; kb-index now groups `tasks/archive/_index.md`
  by year and treats it as the AI digest of archived tasks (bounded reads,
  one line + optional deliverable link per task).

- **Task files gained a `## Plan` section**, sitting between `Description`
  and `Results`. When a task uses confirm mode, the agent now writes the
  approved plan into this section before touching any code — so if the
  session later crashes, hits a usage limit, or gets closed, the plan the
  human already reviewed isn't lost. It also means a task can be picked up
  later, potentially by a different agent CLI (Claude Code → OpenCode), and
  the new agent follows the recorded plan instead of re-planning from
  scratch.
  - The section is read-only in the app — a **Plan** button appears next to
    **Results** in the task dialog header whenever a plan is recorded,
    opening the same kind of rendered-Markdown slide-over (mermaid diagrams
    and tables included). Editing a plan is an approval action, so the right
    place for it is Obsidian, where the human is already reviewing.
    Task cards on the board and in the list view show a small icon when a
    plan is present.
  - Existing task files are unaffected: a missing `## Plan` parses as empty,
    and the app never inserts the header on save — only newly created tasks
    (and the vault template) get an empty one.
- **New setting: task file language** (Settings → Commands → *Task file
  language*, English or 日本語). Controls only the language an AI agent
  writes a task's `## Plan` and `## Results` sections in — it never touches
  code, comments, commit messages, or other repository documentation.

## 0.44.0 (2026-07-19)

- **Music playlists can be moved between workhub installs.** The playlist tab
  bar gained an export and an import button, so a library built up on one
  machine can be reproduced on another instead of re-pasting every URL.
  - **Export** writes a JSON file — either the whole library or just the
    active playlist — through a save dialog. The same selection can also be
    copied to the clipboard as JSON, which is the quicker route when the
    playlist is going to someone over chat.
  - **Import** reads such a file, or JSON pasted on the clipboard, and
    **always appends**: existing playlists are never overwritten or edited.
    Playlist ids are regenerated so an import cannot collide with what is
    already there, and duplicate names get a `(2)` suffix. Anything past the
    10-playlist limit is reported as skipped rather than evicting a playlist.
  - Playback state (active tab, loop, shuffle) is deliberately left out of the
    export — it describes the machine, not the library. Importing also does
    not interrupt the song currently playing.

## 0.43.0 (2026-07-19)

- **Settings → Vault tidy** now reads in English regardless of the OS
  language, and picking a model no longer means typing one from memory.
  - **First run at** replaces the native `datetime-local` field with the
    app's own picker. The native popup — its calendar *and* its Clear/Today
    buttons — renders in the Windows display language no matter what the page
    declares, so a Japanese machine showed a Japanese control in an otherwise
    English UI. The new picker hard-codes English and matches the date picker
    already used for a task's due date.
  - **Model** is now a dropdown instead of a free-text box, offering the same
    catalog as a task's model field: Claude Code's aliases, or opencode's
    model list with recently-used entries pinned to the top. Typing a model
    that isn't listed still works, so models already saved in `config.json`
    keep working.
  - The **Next check** timestamp is formatted in English too.

## 0.42.0 (2026-07-19)

- **Quick capture no longer pastes arbitrary clipboard text.** The window was
  built for links you want to come back to (a Slack message about to get
  buried), but it pasted whatever happened to be on the clipboard, so
  unrelated content usually had to be deleted by hand. Now the clipboard is
  auto-pasted **only when it is a recognized link**, and anything else is
  offered on the existing **Paste clipboard** button instead.
  - Recognized sources: **Slack** messages/threads, **GitHub pull requests**,
    and **monday.com** items. Each tags the task (`slack`, `github-pr`,
    `monday`) and shows a badge in the capture window header; a link that
    matches several shows several.
  - Adding a source later is a one-line change in `src/lib/capture-patterns.ts`
    — the same list drives auto-paste, the badges, and the tags.

## 0.41.0 (2026-07-19)

- **Repos → commit graph**: the commit diff panel is now **resizable** — drag
  the divider between the commit list and the diff to give either side more
  room. The split is remembered across restarts.
- **Maximize the graph**: a new button in the graph header expands the sheet
  to the full window width (and back). The preference is remembered, and
  toggling keeps the loaded commits, the selected commit and the scroll
  position intact.

## 0.40.0 (2026-07-19)

- **Vault tidy**: a built-in routine that keeps the vault easy for AI to
  search by filing stale `inbox/` notes into the knowledge base and refreshing
  the `tasks/archive/_index.md` summary — launched as a headless agent (no
  terminal window). Configure it in the new **Settings → Vault → Vault tidy**
  section (off by default) and documented in the Help tab.
  - **Zero-token scheduling**: whether there is any work is decided by a cheap
    mechanical scan in the app (stale inbox files, or archive-index drift) — an
    agent is launched only when there actually is something to do. Scheduling
    is anchor + interval ("first run at" + "run every N hours", 24 = daily),
    so a run missed while the app was closed is caught up on the next launch
    rather than lost.
  - **Agent / model selectable**, just like a task (Claude Code or OpenCode).
    A configurable inbox age threshold and a set of excluded inbox subfolders
    (default `_wip`) let work-in-progress notes stay untouched.
  - **Manual "Run now"** works even when the schedule is off. Runs are tracked:
    a completion, failure, or stall raises a desktop notification, and a
    **Resume session** button reopens a failed/stalled headless run in a
    terminal (via `claude --resume`) so it can be finished interactively.

## 0.39.0 (2026-07-18)

- **Voice input**: a new global hotkey (`Ctrl+Shift+Space` by default) starts
  and stops local speech-to-text dictation — press once to record, press
  again to transcribe and paste the result into whatever app currently has
  focus (clipboard + simulated Ctrl+V, with the previous clipboard content
  restored afterward). Transcription runs fully offline via `whisper-rs`
  (whisper.cpp), with no cloud calls and no LLM. A small always-on-top,
  non-focusable indicator shows recording (with elapsed time), transcribing,
  or an error, auto-hiding after idle. Configure the hotkey, model
  (`tiny`/`base`/`small`, downloaded on demand and SHA-1 checksum-verified),
  and language in the new **Settings → Voice** tab; documented in the Help
  tab's new Voice Input section.
  - **Live preview**: audio is split into speech chunks (cut on ~600ms of
    trailing silence, or force-cut at 15s) and transcribed as you speak
    instead of only once at stop, so stopping only pays for the tail chunk's
    latency. Each chunk carries the tail of the running transcript as
    whisper's initial prompt so wording stays consistent across chunk
    boundaries. The indicator grows from a small pill into a live preview
    panel showing the accumulated transcript, auto-scrolled to the latest
    text, and shrinks back to the pill on idle or error.
  - **Draggable indicator with remembered position**: the indicator can be
    dragged anywhere on screen; its position is persisted and restored on
    the next recording (falling back to the previous bottom-center placement
    if the saved spot no longer overlaps a connected monitor).
  - **Stop button**: the indicator now shows a small stop button while
    recording (pill and preview layouts), so a recording can be ended with a
    click instead of only the hotkey.
  - **Voice history tab**: every completed transcript is now saved to a new
    **Voice** tab (latest 50, oldest dropped first), regardless of whether
    the auto-paste into the focused app succeeded — a safety net for when the
    paste target lost focus. Each entry shows its timestamp and model, with
    copy and delete actions, plus a "Clear all" action.

## 0.38.0 (2026-07-18)

- **Settings dialog**: the settings screen no longer grows past the viewport as
  options accumulate. It now caps at 85vh with a fixed header and footer (Save /
  Reset stay reachable) and a single scrollable body, and its fields are split
  into **General / Commands / Vault** tabs for scannability. A shared `max-h`
  guard on `DialogContent` keeps any dialog from overflowing the screen, and a
  new `Tabs` UI primitive backs the tabbed layout. The tab body has a fixed
  height so the tab bar stays put when switching tabs.
- **Help tab**: Initial setup now opens with a prerequisite-software step
  (git, Node.js, Claude Code required; Obsidian, OpenCode, and herdr optional)
  and points at the `vault-setup` skill as the automated path. The
  plugin-install step is now a complete manual reference — it lists every
  required plugin (`workhub`, `engineering`, `productivity`, `obsidian`) with
  the correct scope, instead of omitting `workhub` while redundantly
  reinstalling the template's pre-enabled plugins. Each section now has a
  **Copy section** button, and the page header has a **Copy all** button, so
  the guide's steps and commands can be pasted straight into an AI agent
  instead of retyped.

## 0.37.0 (2026-07-18)

- **Help tab**: a new **Help** tab (right of Timer) documents the operations
  and setup that aren't discoverable from the UI — first-run vault/plugin/repo
  setup, screen annotation (ink: double-press Alt + hold, `Alt+S` to cycle
  color), and quick capture (`Ctrl+Alt+N`). A path-scoped rule
  (`.claude/rules/help-screen.md`) and a CLAUDE.md note keep the guide in sync
  when these behaviors change.

## 0.36.0 (2026-07-18)

- Tasks: **priority** is now a first-class, one-click control. It renders as a
  small color-coded badge (grey/amber/red with a leading dot) that cycles
  low → medium → high → low on click — directly from list rows, kanban cards,
  and the task dialog. The optional-details priority dropdown is gone; priority
  moved up beside Status and Assignee in the dialog. List and kanban now share
  a single `PriorityBadge` component instead of duplicating the variant map.

## 0.35.0 (2026-07-18)

- **Quick capture**: a global hotkey (default `Ctrl+Alt+N`, configurable in
  Settings) opens a small always-on-top window with the clipboard pre-pasted
  into the description — type a title, hit Ctrl+Enter, and an `inbox` task
  lands in the vault (with an OS notification). Slack links in the clipboard
  auto-tag the task `slack`. If the preferred hotkey is taken by another app,
  fallbacks are tried (`Ctrl+Shift+N`). The window remembers its position and
  size across opens and can be moved by dragging its header. Long clipboard
  content (>500 chars or >10 lines) is not auto-pasted — a "Paste clipboard"
  button inserts it on demand — and a clear button empties the description
  in one click.

## 0.34.0 (2026-07-17)

- Repos: projects on a WSL share (`\\wsl.localhost\<distro>\...`) now work.
  git commands run inside the distro via `wsl.exe`, fixing the
  "detected dubious ownership" error in the Changes panel (and avoiding the
  slow 9P share). "Open in VS Code" opens such projects with VS Code
  Remote-WSL (`code --remote wsl+<distro>`) instead of Windows VS Code on
  the UNC path.

## 0.33.0 (2026-07-17)

- Tasks: the task dialog can now jump to the task file in **Obsidian**
  (`obsidian://open`). Edit mode gained a header button that flushes pending
  edits and opens the file; create mode gained **Create & edit in Obsidian**,
  which creates the task and opens the new file for rich editing (images,
  full Markdown). Kanban cards and list rows also carry the jump button
  (gem icon), so Obsidian is one click away without opening the editor.
  External edits flow back via the existing vault watcher.

## 0.32.0 (2026-07-16)

- Tasks: the view gained a toggleable, resizable **embedded terminal panel**
  (xterm.js + ConPTY) running the herdr client, so agent progress can be
  watched in-app instead of switching to an external Windows Terminal window.
  New `terminal_embed` setting (Settings dialog, under "Open AI tasks in a
  fresh herdr workspace"): when enabled, launching an agent opens the panel
  and Rust polls briefly for the herdr server instead of spawning `wt`.

## 0.31.1 (2026-07-16)

- Repos: file names containing non-ASCII characters (e.g. Japanese) now
  display correctly in the changes/diff views. git was octal-escaping such
  paths (`\343\201\256`); all git calls now run with `core.quotepath=false`
  so paths are emitted as raw UTF-8.

## 0.31.0 (2026-07-16)

- Repos: git graph context menus reordered by frequency of use — checkout
  actions first, copy actions last, destructive actions at the bottom.
- Repos: any commit can now be checked out from its context menu
  (**Checkout this commit…**), detaching HEAD after a confirmation.
- Repos: the "uncommitted changes" row gained a **Discard changes** menu —
  discard tracked-file changes only, or also delete untracked files, each
  behind a confirmation dialog.

## 0.30.1 (2026-07-16)

- Tasks: long descriptions in the **Edit Task** dialog no longer overflow the
  Description preview box. The preview now stops at a fixed maximum height and
  scrolls internally, matching the user's request.

## 0.30.0 (2026-07-15)

- Tasks: the **Edit Task** dialog gained a **full-screen toggle** in the
  header — the dialog expands to nearly the whole window and the Description
  field absorbs the extra space, for writing long task specs comfortably.
- Tasks: wide content in the Description preview (e.g. fenced code blocks)
  no longer stretches past the dialog edge; code blocks scroll horizontally
  inside the dialog, and a long description scrolls the form instead of
  growing the dialog past the viewport.
- Tasks: markdown previews (Description and Results) now render single
  newlines as line breaks, matching how the same files read in Obsidian —
  previously consecutive lines collapsed into one paragraph.

## 0.29.0 (2026-07-15)

- New **screen annotation (ink) overlay**, ported from the Desktop Ink app:
  double-press Alt and hold the second press to draw temporary strokes on the
  monitor under the cursor; releasing Alt clears them and restores
  click-through. While drawing, **Alt+S** cycles the pen color
  (red → blue → green) and holding **Shift** snaps the stroke to a horizontal
  or vertical line. The feature (including its global key listener) can be
  toggled in Settings — **"Screen annotation"**, enabled by default.
- Ink: Alt detection uses the **Raw Input API** (`RIDEV_INPUTSINK`) instead of
  a `WH_KEYBOARD_LL` hook — low-level hook delivery silently stops when the
  app's own webview holds keyboard focus, which made the gesture dead while
  workhub itself was focused.
- Ink: the current pen color is now visible while drawing — a small
  pen-color chip follows the cursor at its lower right, updating instantly on
  Alt+S. (The chip is a DOM element rather than a tinted OS cursor: WebView2
  caches the visible cursor and ignores CSS cursor changes until a real
  pointer interaction, so a colored cursor could not be refreshed reliably.)

## 0.28.0 (2026-07-15)

- Tasks: the **Edit Task** dialog now closes automatically after launching an
  AI agent from it. Keeping the dialog open let a subsequent close trigger an
  auto-save that wrote the stale draft (including the old `status`) back to
  disk, overwriting the agent's own changes such as `todo` → `doing`.

## 0.27.0 (2026-07-14)

- Tasks: the opencode (and project) combobox dropdowns inside the task
  editor dialog now scroll with the mouse wheel again. They lived inside a
  modal Radix Dialog, and without the combobox's own `modal` popover layer
  the dialog's scroll-lock swallowed wheel events on the portaled dropdown —
  the catalog rendered but wouldn't scroll. Setting it makes the popover its
  own modal layer so wheel and click both work (same fix previously applied
  to the branch switcher in the Git Graph sheet).
- Tasks: when the opencode model dropdown shows a **Recent** group, the
  rest of the catalog now appears under a separate **All models** heading
  instead of continuing the Recent section without a label, so the two
  groups are visually distinguishable.

## 0.26.0 (2026-07-14)

- Tasks: the opencode model picker now shows a **spinner with "Loading…"**
  while the model catalog is still being fetched from the `opencode models`
  CLI, instead of presenting a blank dropdown until the spawn finishes.
- Tasks: opencode model picks are now remembered per app install and surfaced
  at the top of the dropdown in a **Recent** group, so frequently used models
  are one click away instead of re-typed each time. The list is capped at
  five entries (most-recent first) and stale entries are filtered out once the
  catalog is available.

## 0.25.0 (2026-07-14)

- Tasks: add **fable** to the Claude Code model dropdown in the task editor,
  alongside haiku / sonnet / opus.

## 0.24.0 (2026-07-14)

- Tasks (kanban): the column headers (Inbox / Todo / Doing / Review / Done) now
  stay pinned at the top while a column's cards scroll. Previously a tall column
  scrolled the whole board and pushed the status headers out of view; each
  column now scrolls independently with its header fixed.
- Tasks (kanban): add an **Archive** button to the Done column header that
  archives every task in the column in one action, so you no longer have to
  archive finished tasks one by one. It appears only when the column holds at
  least one non-archived task and asks for confirmation first.

## 0.23.0 (2026-07-14)

- Tasks: archiving a task now moves its file into a `tasks/archive/` subfolder
  (and unarchiving moves it back), so the flat `tasks/` listing stays
  uncluttered in Obsidian/Explorer as archived tasks accumulate. The
  `archived: true` frontmatter flag remains the source of truth; the folder is
  kept in sync with it. Archived tasks still reserve their id, stay in the
  index, and remain findable — existing vaults migrate their already-archived
  tasks automatically on load.

## 0.22.0 (2026-07-14)

- Tasks: add a **Copy prompt** button next to the **Launch agent** button on
  task list rows, kanban cards, and in the task edit dialog. It copies the
  exact agent prompt (task id, execution mode, worktree/confirm flags, project,
  and task file) to the clipboard in English so you can paste it into another
  AI terminal manually. The button shows a brief "Copied" check animation for
  feedback.
- Settings: add a manual **Check for updates** section so you can see the current
  version and download/install the latest release from the Settings dialog. After
  the update downloads, a **Restart now** button swaps to the new version without
  leaving the app.

## 0.21.0 (2026-07-14)

- Tasks: the **Launch agent** control is now a compact icon button (a robot)
  instead of a text button, with a tooltip for discoverability. On the list it
  sits at the row's end; on kanban cards it tucks into the meta line so the card
  no longer carries a full-width button. Clicking it plays a "launching"
  animation that holds for a couple of seconds and then flashes a success
  check — because spawning the terminal returns before its window is visible,
  this bridges the previously confusing gap where a click seemed to do nothing.
- Tasks: the edit dialog header gains a **Launch agent** icon button for
  `claude-code` / `opencode` tasks, so you can start an agent without leaving
  the editor. It flushes your pending edits to disk first, so the agent always
  reads the current task content.

## 0.20.0 (2026-07-13)

- Tasks: the task **Description** now renders as markdown when you're not
  editing it — URLs become clickable links that open in your browser, and
  formatting (lists, headings, code) is shown inline. Click the description to
  switch back to raw-markdown editing; blur to return to the preview. This is a
  lightweight step toward an Obsidian-style reading/editing experience.
- Tasks: a new **Results** button in the edit dialog header opens a slide-over
  sheet showing the task's `## Results` section as rendered markdown. Fenced
  code blocks get a hover **copy** button. The Results section is read-only —
  the app never rewrites it.
- Git Graph: the header gains a **branch switcher combobox** listing every
  local and remote branch, split into **Local / Remote** groups. Type to filter
  (handy when a repo has many branches) and select one to check it out — remote
  branches are checked out via git's DWIM, creating the local tracking branch as
  needed.
- Repos: the row menu's **Switch branch** submenu gains a filter box and
  **Local / Remote** groups, and can switch to remote branches too (not just
  local) — the remote is checked out via git's DWIM.

- Repos: new **Changes** panel (toolbar toggle) — a built-in, VS Code-style
  view of a repository's uncommitted work without leaving Workhub. Click a
  repo row to show its working-tree changes as a file list with a unified
  diff; the panel auto-refreshes every few seconds while the window is
  focused, so an agent's edits appear as they happen. Untracked (brand-new)
  files are now included alongside tracked modifications — the diff for a new
  file renders its full contents as additions. The list/diff split and the
  panel's own left/right split are resizable (shadcn `resizable`) and their
  sizes persist across restarts.
- Repos: the changed-file list (both the new Changes panel and the Git Graph
  diff panel) can now be shown as a **folder tree** (default) or a flat path
  list, toggled with an icon button. The tree compacts single-child folders
  (e.g. `src/components/repos`) and starts fully expanded; the view choice
  persists across the app.
- Repos: the project list now **auto-refreshes git status** every 5 seconds
  while the Repos tab is visible and the window is focused, so branch,
  ahead/behind, and uncommitted-change badges stay current as an agent works.
  It reads local status only (no network fetch), updates quietly without the
  per-row refresh spinner, and skips repos with an in-flight git operation.
- Git Graph: branch/remote ref right-click menus gain a **Copy branch name**
  item; hovering any ref badge (and the header's current-branch badge) now
  shows the full name in a tooltip when it's truncated; and the panel no
  longer closes on an outside click (which could fire unexpectedly while a
  commit context menu was open) — close it with the header's × button or
  Escape.

## 0.18.0 (2026-07-12)

- New **Timer** tab (right of Music): a countdown timer for focused work
  sessions. Pick 5 / 15 / 30 / 60 minutes or type any duration, then
  start / pause / resume / reset. The countdown keeps running while you work in
  other tabs.
- When it hits zero, the timer plays an alarm (beeps synthesized with the Web
  Audio API — no bundled audio file) and raises a desktop notification. Both
  are individually switchable and the volume is adjustable; the sound, volume,
  notification and last-used duration settings persist across restarts.
- Tasks: fixed the Create button flashing briefly when closing an Edit Task
  dialog. The rendered dialog mode is now held stable during the exit
  animation so the footer does not switch from Edit to Create while the dialog
  is still visible.

## 0.17.0 (2026-07-12)

- Repos: new **Worktrees** panel (toolbar button). Lists the git worktrees of
  your registered repos via `git worktree list`, grouped by task id, so you
  can see every task worktree at a glance without asking an agent. Each row
  opens in VS Code / Explorer / a terminal, or is removed in place
  (`git worktree remove`) with a confirmation dialog — force is required for a
  dirty worktree, and deleting the `task/<id>` branch is a separate opt-in with
  an unmerged-loss warning. A multi-repo task's worktrees open together as one
  VS Code workspace.
- Settings: new **Worktree root** setting (default `C:/repos/.worktrees`) — the
  directory task worktrees live under.
- Tasks: task worktrees are now laid out task-first as
  `<root>/<task-id>/<repo-name>` (previously `<root>/<repo-name>/<task-id>`),
  so a multi-repo task keeps all its worktrees under one `<task-id>/` folder.
  Applies to newly created worktrees; the Worktrees panel lists existing ones
  regardless of layout. (Requires the `workhub` plugin 0.8.0 for the matching
  `task-start` instruction.)

## 0.16.1 (2026-07-12)

- Repos: the checked-out branch is now obvious in the Git Graph. Its ref badge
  is filled instead of outlined (a detached `HEAD` badge likewise), the HEAD
  commit's row gets a tint and a left accent, and the HEAD dot's ring is drawn
  in the foreground color so it stays visible on every lane hue.

## 0.16.0 (2026-07-12)

- Tasks: every button now shows a pointer cursor on hover (previously the
  default arrow), so clickable controls read as clickable.
- Tasks: new per-task **Confirm mode** toggle in the task dialog. When on, an
  agent launched for the task drafts a plan and waits for your approval before
  executing instead of running autonomously — claude starts in plan permission
  mode and opencode drops `--auto`. This fixes task Descriptions that ask the
  agent to confirm being ignored because the launch prompt hard-coded "run
  without asking".
- Tasks: new per-task **Git worktree** toggle in the task dialog. When on, a
  launched agent works in a dedicated git worktree
  (`<repo>/../.worktrees/<repo>/<task-id>` on branch `task/<task-id>`) so
  parallel tasks on the same repository don't collide. Off by default. The
  `task-start`/`task-report` skills create and (on request) clean up the
  worktree.

## 0.15.0 (2026-07-12)

- Fix "Checkout" on a remote branch in the Repos git graph doing nothing.
  Checking out a remote-tracking ref (e.g. `origin/main`) now switches to the
  local branch that tracks it, creating it if it does not exist yet (git's
  `--guess`/DWIM behavior). Previously it ran `git switch origin/main`, which
  git rejects, so the branch never changed.
- After checking out a branch, if the local branch trails its upstream, a
  confirmation dialog offers to pull (`--ff-only`) — mirroring the VS Code Git
  Graph flow.
- The `origin/HEAD` symref alias no longer offers a (non-functional) Checkout
  action in the graph context menu.

## 0.14.0 (2026-07-12)

- Music: playlist tabs can now be reordered by dragging them.
- Music: right-clicking a song in the playlist opens a context menu with
  "Move to playlist" (moves the song to another playlist) and "Remove from
  playlist". A move is refused if the song already exists in the target
  playlist.

## 0.13.0 (2026-07-12)

- Task edit dialog now saves directly to the task file as the user edits,
  removing the explicit Save and Reset buttons. Changes persist on a 1s
  debounce and again immediately when the dialog closes. Errors are shown in
  the status bar (Plan A / option 1).
- New task creation keeps a single "Create" button; the pre-creation draft is
  still restored from `localStorage` if the dialog is accidentally closed.

## 0.12.0 (2026-07-12)

- Auto-save task dialog drafts to `localStorage` as the user types. If the
  dialog is accidentally closed while creating or editing a task, the in-progress
  input is restored the next time the dialog opens. Drafts are cleared on
  successful save and can be discarded with the new "Reset" button.

## 0.11.1 (2026-07-12)

- Simplify the task dialog by moving infrequently-used fields (Priority, Due,
  and Tags) into an expandable "Optional details" accordion. Existing values
  are summarized on the collapsed trigger and the section opens automatically
  when any optional detail is set.
- Standardize all component, custom-hook, and utility filenames under `src/`
  to lowercase kebab-case (e.g., `TaskDialog.tsx` → `task-dialog.tsx`,
  `useYouTubePlayer.ts` → `use-youtube-player.ts`, `taskBody.ts` →
  `task-body.ts`) and update every import path accordingly.
- Add `.claude/rules/file-naming.md` to enforce the lowercase-kebab-case rule
  for future files under `src/`.

## 0.11.0 (2026-07-12)

- Task dialog controls now use shadcn/ui throughout: Project and Model are
  editable comboboxes (pick a known value or type an arbitrary one) and Due is
  a Popover + Calendar date picker, replacing the native `<input list>` and
  `<input type="date">`. The calendar renders in English regardless of OS
  locale.
- Changing a task's Assignee now clears the Model field, so a stale selection
  from another agent no longer carries over. The Model field is disabled for
  `me` (human) tasks, which launch no AI agent.
- Fix Music continuous playback: when a track ended, the player advanced to the
  next video but stopped immediately. The `currentVideoId` sync effect re-cued
  every id change (`cueVideoById` loads without playing), clobbering the
  load+play that `playNext`/`play` had just done. It now cues only when the
  player is idle (async vault hydration), leaving active playback alone.

## 0.10.0 (2026-07-12)

- Fix shadcn/ui animations: `tw-animate-css` was never imported, so the
  commit-graph sheet now actually slides in/out and dialogs fade/zoom.
- The task dialog's model suggestions for opencode-assigned tasks are now
  fetched from the `opencode models` CLI (cached per app run) instead of a
  hardcoded list; claude-code keeps haiku/sonnet/opus.
- New `task-cli.mjs` script in the workhub plugin (list/start/update/report)
  so agents no longer hand-edit task frontmatter; it preserves bodies
  byte-for-byte, regenerates `_ai/index/tasks.json` on every write, and
  prefers the current directory when it is a vault. The task skills now use
  it as their primary path (plugin 0.6.0).
- Task board polish: tag badges on list rows and kanban cards, due dates
  shown on kanban cards and colored red/amber when overdue/due today, a tag
  filter in the toolbar, and Project suggestions now include repositories
  registered in the Repos view.

## 0.9.1 (2026-07-12)

- Remove leftover references to `agent-harness` (workhub's predecessor
  repository) from plugin docs, skills, and hook examples; examples now use
  neutral project names or refer to "the workspace working directory / vault"
  instead of a fixed repo.

## 0.9.0 (2026-07-12)

- Each repository row in the Repos list gains an inline "Open terminal" icon
  button next to the commit graph button (the context-menu entry remains).

## 0.8.1 (2026-07-12)

- New `vault-setup` skill in the `workhub` plugin: one-shot machine
  onboarding for a workhub vault — checks/installs required software (git,
  Node.js, Claude Code, optionally OpenCode/Obsidian), initializes the vault
  via `vault-init` when missing, walks through the Claude plugin trust setup,
  and runs the OpenCode sync/check scripts.

## 0.8.0 (2026-07-12)

- Tasks gain an optional `model` frontmatter field, editable in the task
  dialog. When set, AI agent launches for the task pass `--model <model>` to
  the agent CLI (works for both Claude Code and OpenCode); when empty the
  agent's own default model is used. Files without the field are unchanged.

## 0.7.0 (2026-07-12)

- Selecting a commit in the commit graph now opens a diff panel showing the
  files changed by that commit (with added/removed line counts) and, per file,
  the unified diff with syntax-highlighted additions and deletions. The
  uncommitted-changes row shows the worktree diff against HEAD the same way.

## 0.6.0 (2026-07-12)

- The commit graph now opens in a slide-in sheet over the Repos list instead
  of replacing the whole view, and each repository row gains an inline commit
  graph icon button (in addition to the existing context-menu entry).

## 0.5.1 (2026-07-11)

- Bundle the previously externally-installed recommended skills directly in the
  workhub marketplace. `productivity` now ships `grilling`, `handoff`, and
  `writing-great-skills`; `engineering` already contained its recommended set,
  so its `install-recommended-skills` wrapper is removed. Both plugins' own
  `install-recommended-skills` skills are deleted, removing the dependency on
  the upstream `mattpocock/skills` repository remaining available.

## 0.5.0 (2026-07-11)

- AI task launches can now open a fresh herdr workspace instead of a plain
  terminal window. A new "Open AI tasks in a fresh herdr workspace" setting is
  enabled by default; when herdr is not installed or workspace creation fails,
  the launch falls back to the legacy terminal command automatically.

## 0.4.2 (2026-07-11)

- Fix task agent launches ignoring the task's `assignee`: OpenCode-assigned
  tasks now launch the configured OpenCode command instead of always launching
  Claude Code. A separate "OpenCode command" setting is added to Settings; the
  existing "AI agent command" is now labeled "Claude Code command".

## 0.4.0 (2026-07-11)

- Tasks can now be archived and deleted from a right-click context menu on
  Kanban cards and list rows. Archiving sets an `archived: true` frontmatter
  flag (the file stays in `tasks/`); archived tasks are hidden from the board
  by default and excluded from AI task listings. A new "Archived" toolbar
  toggle shows them (dimmed, with an `archived` badge) and offers Unarchive.
- Deleting a task moves its Markdown file to the OS recycle bin (restorable,
  never a hard delete) after a confirmation dialog, via the new `delete_task`
  command.
- The `_ai/index/tasks.json` index now carries the `archived` field; the
  `task-list` skill excludes archived tasks by default and `task-start`
  refuses to start them. Existing vaults keep working unchanged — an absent
  flag means not archived (re-run vault init to refresh the template docs).

## 0.3.0 (2026-07-11)

- Task AI sessions now always start in the vault (the agent-harness home)
  instead of the task's repository; the `task-start` skill resolves the
  target repository via the vault's `.claude/project-context.json`. The
  hardcoded `C:/repos/<name>` project-path convention is removed.
- Registered projects are synced into the vault's
  `.claude/project-context.json` on every config save and on vault init
  (merge-safe: hand-edited fields and manually registered entries are
  preserved).
- Vault init skips dev artifacts in the template working copy
  (`node_modules/`, `.claude-plugin-sync-manifest.json`).

## 0.2.5 (2026-07-11)

- Move the configured vault path indicator from the Tasks toolbar to the top
  app bar so it is visible from every tab.

## 0.2.4 (2026-07-11)

- Fix task description not appearing after creation: align the Rust task
  creation body with the vault template parser (`## Description / ## Results`)
  and pass the description body in a single `create_task` call instead of a
  separate follow-up update.

## 0.2.3 (2026-07-11)

- Replace native `<select>` elements in the Tasks view and task dialog with
  shadcn/ui `Select` for consistent theming and better readability.
- Unify Tasks screen labels and vault headers to English for consistent UI
  copy.

## 0.2.2 (2026-07-11)

- Fix `check_vault_path` command argument naming so the frontend's `vaultPath`
  is correctly received by the Rust backend.
- Add error handling around the vault existence check so a failure shows the
  vault selection prompt instead of leaving the Tasks view blank.

## 0.2.1 (2026-07-11)

- Fix vault-path handling on startup: only prompt for a vault folder when the
  configured path is missing or no longer exists; otherwise load tasks
  immediately.
- Keep the app-level Settings dialog in sync when a vault folder is chosen from
  the Tasks view, preventing accidental overwrite of the vault path on the next
  Settings save.
- Skip starting the file watcher on startup when the configured vault path does
  not exist.

## 0.2.0 (2026-07-11)

- Music player (new Music tab), ported from
  [tube-loop-player](https://github.com/atman-33/tube-loop-player): add
  YouTube videos by URL (title fetched via oEmbed), multiple playlists
  (create/rename/delete/clear, drag & drop reordering), loop all/one and
  shuffle playback. Playback keeps running while switching tabs.
- Playlists are persisted in the vault at `_ai/music/playlists.json`
  (no cloud sync; the vault is the source of truth).

## 0.1.0 (2026-07-11)

- Initial release, scaffolded from [devdeck](https://github.com/atman-33/devdeck)
  v0.5.0 (its repository-management features live in the Repos tab).
- Task management MVP: tasks stored as Markdown + frontmatter in a dedicated
  Obsidian vault; list/kanban views with drag & drop (status change and manual
  ordering via the `order` field); filters; live sync via file watching;
  `_ai/index/tasks.json` machine index.
- Launch Claude Code / OpenCode on a task in its target repository (vault
  fallback for tasks without a project).
- Bundled Claude Code marketplace + `workhub` plugin (`task-list`,
  `task-start`, `task-report`, `vault-init` skills; report-reminder and
  vault-write-guard hooks) and the vault template.
- App-level settings, self-update from GitHub Releases, dark-native controls,
  new app icon.
