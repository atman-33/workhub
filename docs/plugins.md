# workhub plugin marketplace

The workhub repository is the single source of Claude Code plugins for the
workhub vault harness. The vault created from `vault-template/` is the default
working directory for AI agent sessions (Claude Code / OpenCode); plugins
provide all reusable skills, hooks, agents, and MCP launchers so that the vault
itself carries only configuration — never skill copies.

Plugins were migrated here from the now-deprecated `atman-marketplace`
repository. The marketplace manifest lives at
[`.claude-plugin/marketplace.json`](../.claude-plugin/marketplace.json).

## Scope policy

Every plugin is classified on two axes: its **tier** (required / recommended /
optional) and **user scope vs project scope**.

The tier answers one question — *what breaks without it?*

- **required**: an app feature or an agent launch stops working. Exactly one
  plugin qualifies. `workhub` is named directly in the app's own launch prompts
  (`task-start`, `task-report`, `/wiki-ingest`), owns the skills the Schedule and
  Mindmap tabs run, and its `hooks/harness/` scripts are the sole readers of the
  `.claude/project-context.json` the app writes — without them the repositories
  registered in the app never reach an agent at all.
- **recommended**: nothing breaks, but the harness is noticeably worse. A tab
  that explains its own absence (`persona`) belongs here, not above it. So does
  `engineering`: how a team commits, branches and reviews is that team's own
  call, and switching those conventions off must not take the app with them.
  And so does `obsidian`: the vault itself is an Obsidian vault, and the
  knowledge-base skills assume its CLI (falling back when it is absent).
  That is why the app-coupled hooks moved out of it and into `workhub`.
- **optional**: a matter of taste or of which tech stack a repository uses.

Scope answers a different question — *where do you want to switch it on?* — and
the default answer is **user**:

- **User scope** (installed once per machine, `claude plugin install` with no
  flag): available from any working directory, and one toggle in the app's
  **Plugins** tab or in `/plugin` turns it on and off. This is the default for
  everything, including plugins that need a vault or a project config: needing
  something is not a reason to be installed narrowly.
- **Project scope** (enabled in one repository's `.claude/settings.json`): for a
  plugin that would be actively wrong outside that one repository. Nothing in
  this marketplace currently is, which is why no entry below is `project` only.

**Gating is the plugin's own job.** A user-scope plugin's hooks run in every
session on the machine, so a hook that depends on a vault, a
`project-context.json` or a `team-context.json` must no-op when that file is
absent — and, where it finds the file through machine-level config rather than
through the cwd, must also check that the session is actually inside the thing
that config describes. `workhub`'s `hooks/lib.mjs` is the worked example: it
accepts the app's configured vault only while the cwd is inside it, so a session
in an unrelated repository gets no profile injection, no memory injection and no
transcript captured into the vault database. A hook that cannot gate itself does
not get user scope.

**Placement rule for new skills:** put a skill in the plugin whose *use* it
shares — `workhub` for the vault, the task board and the app; `engineering` for
the development workflow; `authoring`, `agent-ops`, `claude-tooling` or `zenn`
for personal tools. A dependency on the vault or on project context is not by
itself a reason to pick a different plugin, and never a reason to reach for
project scope.

**How the user-scope plugins are cut.** By what is needed together in one
session, not by subject. That is why `agent-ops` holds eight skills (they all
presuppose a multiplexer) and `zenn` holds two: Zenn writing never co-occurs
with the other three, so a separate plugin keeps its guides out of every other
session. A skill is not a plugin — split further only when a group turns out
to be loaded for work that never uses it.

**Before a skill is a plugin at all:** a skill only its author will ever run
does not need one. It can live in the vault at `.claude/skills/<name>/SKILL.md`
(agents at `.claude/agents/<name>.md`), where the app's template never touches
it — `_ai/template-manifest.json` lists the managed paths one by one and those
are not among them. Prototyping there is cheaper than shaping a plugin around a
workflow that has run twice. Promote it once someone else would use it: rewrite
it in English under `plugins/<plugin>/skills/`, register the plugin here if it
is new, then delete the vault copy. `.opencode/scripts/sync-claude-skills.mjs`
mirrors vault-local skills into `.opencode/skills/` (agents into
`.opencode/agent/`), listing them as `(vault-local)`.

Note: the OpenSpec workflow itself is **not** bundled here — it is an
independent OSS project distributed via its own package/plugin install, not
something this marketplace needs to maintain.

## Plugin catalog

The tier and scope of every plugin below are also carried machine-readably in [`.claude-plugin/catalog.json`](../.claude-plugin/catalog.json),
which is what the workhub app's **Plugins** tab reads — Claude Code itself never
looks at that file. It deliberately holds no `version`, `description` or
`author`: each plugin's own `plugin.json` remains the single source for those.
The table here and that file must agree; `src/lib/plugin-catalog.test.ts` fails
CI when they drift, so a plugin added, removed or re-classified has to be
changed in both.

| Plugin | Tier | Scope | Contents |
|---|---|---|---|
| `workhub` | **Required** | user or project | Task-board skills (`task-list`, `task-start`, `task-report`, `task-handoff` — recommends continuing a freshly filed task in the current session or handing it to a new one, and hands it off as a Claude Desktop chip; `task-chain` — runs an ordered list of tasks back to back, one subagent per task, with the owner choosing up front how `confirm: true` and PR merging are handled; `task-orchestrate` — triages a pile of tasks within or across projects, advises on order, parallelism and worktree use, and dispatches the approved ones through `task-handoff` / `task-chain`;  `task-sequence` — proposes an execution order for the open tasks from dependencies, blocks, priority and due dates and, once approved, writes it with `task-cli reorder` / `move` (the per-status `order` the sidebar and the board both read); `vault-init`, `vault-setup`), vault layout migrations (`vault-upgrade` — carries an existing vault through a structural change, one migration at a time: it shows what would move, refuses a dirty worktree, never deletes and never overwrites, and is a no-op once done; a vault left behind by such a change breaks silently, since the hooks gate on paths that no longer exist; `auto-memory-to-wiki` — the per-machine half of the move to the wiki, since Claude Code's auto-memory lives outside the vault and no release reaches it; `memory-notes-to-wiki` — folds the old `memory/notes/` decision notes into wiki pages, one run per project, which no migration can do because each note needs placing by judgement), project onboarding (`project-start` — the project-level counterpart of `task-start`: reads `projects/NNNN-<slug>/README.md` first, follows its reading order only as far as the request needs, resolves the project's `repos:`, and reports goal / status / source / work in flight; read-only), team shared spaces (`shared-space` — surveys a knowledge base that lives outside the vault, a network drive or a Drive/SharePoint folder, and records how the team organises it in `projects/NNNN-<slug>/shared/`; the Projects tab reads those notes and offers the prompt that launches it), diagram editing (`diagram-edit` — rewrites any diagram note (schedule, mindmap, 2x2 matrix, business flow, PFD) from a natural-language instruction: it reads the note's `type` and follows that kind's rule file; launched by the app's Diagrams tab), the vault's wiki and note-zone skills (`wiki-ingest`, `wiki-query`, `wiki-lint` — the wiki's three operations, plain Markdown and grep with no setup or database — and `kb-index` for the zone indexes), project document audit (`project-docs-audit` — surveys where one project keeps its documents read-only, reports numbered candidates such as misplaced design notes, scattered areas, stale drafts and broken links, and moves or fixes only the ones the owner picks), the `strategist` skill (a counsel that reads `strategy/` — the owner's north star, present state and bottlenecks — argues with the gaps between them, and writes the conclusions back; it borrows a character from `persona` when that plugin is installed and runs unstyled when it is not), the workhub app's own release procedure (`release-app` — bump, changelog, tag, push, verify the published assets), vault write-guard / task-sync hooks, and the harness hooks in `hooks/harness/` (`inject-project-context` — the sole reader of the `.claude/project-context.json` the app writes; `inject-target-rules` and `inject-extended-rules` — the sibling-repository CLAUDE.md and `rules-ex` injection Claude Code does not do on its own), together with the three skills that write what those hooks read: `setup-project-context`, `setup-rules-ex` and `capture-rule`. Hooks and skills came from `engineering`, which stopped being required the moment they left it — a setup step for a required plugin cannot sit inside an optional one, which is exactly what made `rules-ex` unusable for a team that switches the development workflow off. Meaningless outside a vault, and every hook here gates on finding one. |
| `workhub-claude-mods` | Optional | **user** | Claude Code *mods* (interface extensions, loaded from `hooks/hooks.json`'s `modules` key rather than as skills or hooks) for a workhub vault. Ships `workhub-tasks`: a sidebar pane listing the vault's tasks by status (Doing / Review / ToDo / today's Done), a project filter, buttons that open the task or its backlog item in Obsidian (Windows, macOS and Linux), and a row dropdown that moves a task between Done / Doing / ToDo / Review / Inbox / Archive and marks it blocked, through the `workhub` plugin's `task-cli`, an Inbox toggle, and a quiet row (with in-flight counts) to reopen the pane after it is closed. Kept apart from `workhub` on purpose: a mod that fails to load must never reach the required plugin, and someone who never uses the app should not carry it. At user scope it is safe everywhere because the plugin gates itself: it looks for a vault (`tasks/` and `_ai/`) from the session directory upward and does nothing outside one (T-1475). Claude-only: a mod has no OpenCode form, so `/sync-claude-user-plugins` leaves it out like every plugin outside its closed set. |
| `engineering` | Recommended | **user** | Development workflow: the `test-runner` sub-agent, `post-format-project`, and skills (commit, PR, branch, ADR, system design documents, bug investigation, review/test/onboarding guides, …). Test-first development, codebase design, spec/ticket flows and plan grilling are not here: they used to ship as vendored copies of `mattpocock/skills` v1.0.1 and were removed in favor of the upstream `mattpocock-skills@claude-plugins-official` plugin, which carries the current versions (`tdd`, `codebase-design`, `to-spec`, `to-tickets`, `grill-with-docs`, …) — install it at user scope alongside this one to keep those workflows. The serena and context7 MCP launchers it used to carry left for `mcp-serena` and `mcp-context7` (below) — an MCP server can only be switched off by switching off the plugin that registers it, so bundling them here meant paying for a Python toolchain and a pair of language servers to get a commit-message skill, and a serena that failed to start looked like an engineering-workflow failure. Nothing here requires either server. Recommended rather than required because commit messages, branch names and review flow are a team's own conventions, and a team on different ones should be able to switch this off without breaking the app — which is why the app-coupled rule-injection hooks, and the `setup-project-context` / `setup-rules-ex` / `capture-rule` skills that feed them, now live in `workhub`. `setup-all` stays here and delegates to the first two, skipping them with a note when `workhub` is absent. The role-based delegation it used to carry — the `code-explore`, `implementer` and `heavy-implementer` sub-agents and the `inject-role-delegation` hook that told sessions to use them — was removed (T-0451): the injected criteria pushed every session towards delegating against Claude Code's own default, a delegated implementation re-reads context the main session already holds, and `code-explore` duplicated the built-in `Explore` agent. Releasing is deliberately not here — a release procedure is repository-specific, so it belongs in that repository's `.claude/rules/` plus a repository-specific skill (e.g. `workhub`'s `release-app`). |
| `mcp-serena` | Optional | **user** | The [serena](https://github.com/oraios/serena) MCP server and nothing else: symbol-aware code retrieval and editing (`find_symbol`, `find_referencing_symbols`, `replace_symbol_body`, …), started through a Node launcher that branches on platform so one `.mcp.json` serves Windows and WSL. Needs `uv`/`uvx` on `PATH`, pulls Serena from git on first launch, and starts a language server per language — by far the heaviest thing in this marketplace, which is the whole reason it is separately switchable. Its README carries the troubleshooting for the failure mode that is easiest to misread: an old `~/.serena/serena_config.yml` carrying `token_count_estimator: TIKTOKEN_GPT4O` makes the agent download a tiktoken encoding at startup, which dies with an SSL error on any machine whose TLS is intercepted, and takes the server down with it (T-0283). Off by default everywhere: the vault template's `opencode.json` no longer registers a `serena` server or ships its launcher (T-1359), so OpenCode starts without it too; install this plugin for Claude Code, or add an `mcp` entry that runs the plugin's `mcp/serena-mcp-launcher.mjs` to `opencode.json`, when you want it. |
| `mcp-context7` | Optional | **user** | The [context7](https://github.com/upstash/context7) MCP server and nothing else: current library and framework documentation, so an answer about a dependency comes from its docs rather than from training data. Needs only Node — it falls back to `npx -y @upstash/context7-mcp`, and a global install just makes startup quicker. No API key. Its own plugin rather than a shared `mcp` one with `mcp-serena`: the two have nothing in common but the transport, and bundling them would mean switching serena off takes context7 with it — which recreates, one level down, exactly the problem the split was made to solve. |
| `claude-tooling` | Optional | **user** | Extending and maintaining Claude Code itself: `create-claude-command`, `install-skill`, and `manage-desktop-routines`. Carries the `SessionStart` plugin-update notice, which reports outdated plugins across every marketplace. That notice is the whole story of this plugin's tier: it was why the plugin used to be required, then the app's **Plugins** tab answered the same question — for every registered marketplace since T-0238, not just this one — in one place and without a session, which left a recommendation resting on nothing. What remains is authoring commands and skills: useful, and a matter of whether you extend Claude Code at all, which is what optional means here (T-0297). No vault or project-context dependency. |
| `authoring` | Optional | user | Writing text deliverables and handing them over: `create-readme`, `create-claude-md`, `create-release-notes`, `create-work-log`, and `post-to-slack` as the delivery step. Visual deliverables moved to `visuals`: `draft-deck` and `prepare-proposal-deck` both stopped at a prompt for an external design tool, and `generate-html-report` emitted HTML with no design system behind it, so all three were removed rather than left competing with a skill that renders the thing here. No vault or project-context dependency. |
| `visuals` | Optional | user | Visual deliverables as self-contained HTML, and the PDF that gets handed over: `html-deck` (a presentation on a fixed 16:9 stage — content and timing first, three real style previews, generation, browser verification for overflow and overlap), `html-diagram` (inline SVG on an editorial grammar — eight types, six mandatory connector rules, a 9-node budget, and `self-check.mjs` for the accessible-SVG contract, single-file safety and diagonal connectors), `html-doc` (explainer, one-pager, report, dashboard, comparison) and `html-to-pdf` (headless Chromium; `--mode page` paginates a document by its `@page` CSS, `--mode slides` captures a deck one slide per page, which print CSS cannot do properly — it emits portrait pages with every inactive slide blank). `shared/` carries the design system and the single-file skeleton so the rules are written once rather than per skill. Derived from four MIT upstream projects — see `plugins/visuals/NOTICE.md`. Optional because it is a matter of what you produce, not of the harness working; kept separate from `authoring` because the two share no rules, only a verb. Playwright is installed on first use into `~/.workhub/visuals-playwright`, never into the project. No vault or project-context dependency. |
| `agent-ops` | Optional | user | Running agents in a terminal multiplexer, and the setup behind it: `setup-herdr`, `setup-zellij`, `herdr`, `handoff`, `handoff-go`, `launch-team`, `sidekick-go`, `wsl-vscode-doctor`. Kept as one plugin because every skill here presupposes a multiplexer that can split panes and spawn agents — splitting them would separate `handoff-go` from the herdr it drives. The workhub app launches AI tasks into a herdr workspace by default, so `setup-herdr` is usually the first thing a new machine runs. No vault or project-context dependency. |
| `zenn` | Optional | user | Zenn tech-blog writing: `zenn-blog-writing` (house style) and `zenn-markdown` (Zenn-flavoured syntax). Two skills, kept separate deliberately: they are needed only on the days an article is written and never alongside the other three plugins, which is exactly when a separate plugin earns its keep. No vault or project-context dependency. |
| `writing` | Optional | user | Natural Japanese business writing and rewriting: `natural-japanese` (style constitution, doctype guides and readability principles for writing; a meaning-preserving rewrite procedure with Node `lint` and `diff` checks for fixing machine-sounding text — a script-light merge of coji/natural-japanese and the ideas of nanaism/yomiyasu, see `plugins/writing/NOTICE.md`). One skill on purpose: two stacked style skills interfere. The home for future writing-quality skills; platform-specific writing stays in `zenn`. No vault or project-context dependency. |
| `thinking` | Optional | user | Skills that ask instead of answer, so the understanding or the structure ends up in the owner's head: `teach-back` (quizzes you on a document, one question at a time, until you can explain it to someone else — definitions, numbers, evidence, background, scope — and logs the document's own gaps apart from yours; a rewrite borrowing ideas from four MIT skills, see `plugins/thinking/NOTICE.md`) and `ladder` (structures a concept `down` into definition, purpose, desired state, components and observable conditions, or climbs `up` from a symptom through facts and causes to the purpose and the state worth aiming for, closing each level on the owner's explicit agreement) and `tree-review` (checks an existing logic tree for flaws — symptom mixed with cause, causes that stop at "not done", mixed axes, loops to the root, fact versus hypothesis — and, one question at a time, groups its leaf causes into three to five major issues; reports its review as findings and never writes the tree back). Kept apart from `grilling` (`mattpocock-skills`), which questions a plan's decisions and offers the answer, and from `strategy-decompose`, which starts from a strategy handed down and audits it. No scripts, no vault or project-context dependency. |
| `strategy` | Optional | project or user | Turning a strategy handed down from above into your own organization's target states: `strategy-decompose` (take in the upper strategy, close the unknowns with the owner, decompose it into aspects and states, audit, output an xlsx) plus the `strategy-auditor` agent, which checks a decomposition for necessity, sufficiency and overlap from a context other than the one that wrote it. Ships `build_xlsx.mjs` / `read_xlsx.mjs` so the workbook shape does not drift between runs. No vault or project-context dependency. |
| `team-ops` | Optional | user or project | Team operations on a shared folder as SSoT: team knowledge base, file-based backlog + sprints, multi-repo dev-main tracking, daily burndown/spec reporting. Needs `.claude/team-context.json` (see `plugins/team-ops/docs/design.html`). |
| `team-comms` | Optional | user or project | Asynchronous discussion between each member's coding agent over a shared folder (Drive/OneDrive/file server): one thread per topic, one immutable file per post, research shared as attachments instead of hand-delivered documents. Write conflicts are made impossible rather than resolved — files are never edited, every filename carries its author's agent id, and names cannot collide — so a sync conflict copy is treated as a bug report and surfaced by `comms scan`. The SessionStart hook is silent unless the working directory has focused a thread (`comms focus`), which is what keeps a session that is not discussing anything from paying for the mechanism; the sole exception is a one-line count when you are named in a post. Needs `.claude/team-comms.json` (see `plugins/team-comms/docs/design.html`). Separate from `team-ops` on purpose: joining a discussion must not require adopting a backlog-and-sprint workflow, so the two share no code and no config. |
| `memory` | Recommended | project or user | Long-term memory for agent sessions on a workhub vault (`memory-setup`, `memory-recall`, `memory-doctor` + a capture hook backed by the bundled `engine/`). Every session's Q&A pairs are captured into `<vault>/_ai/state/memory.db` and searched on demand by hybrid keyword + vector search; nothing is injected beyond a warning when recording has stopped. Fully local: a Japanese-capable embedding model (Ruri v3) runs on the CPU, nothing leaves the machine and no LLM is called. Split out of `workhub` in T-0367 so memory can be switched off on its own — it is the one part of the harness with a per-machine setup step (~320 MB model) and a database of its own, and a vault that does not want either should not have to give up the task board to say so. Needs `memory-setup` once per machine; until then the hooks stay silently disabled and the app shows a reminder. |
| `obsidian` | Recommended | project or user | Generic Obsidian format helpers (Obsidian Flavored Markdown, Bases, JSON Canvas, Obsidian CLI, defuddle). Vault-agnostic — useful in the workhub vault and any other vault. Recommended because the vault itself is an Obsidian vault: the `workhub` knowledge-base skills assume the Obsidian CLI (with a fallback when it is absent), and OpenCode sessions ship these skills by default (T-0303). |
| `persona` | Recommended | project or user | Switchable response personas over a shared token-reduction engine. Bundled characters (`holmes`, `genshijin`, `noctis`, `lunafreya`, `ignis`) live in the plugin — `holmes` doubles as the worked example of a character file written entirely in English;  user-defined ones live in `~/.claude/personas/` so they survive plugin updates. Three compression levels, persisted across sessions in `~/.claude/persona.json`. Character-agnostic subskills (commit, review, compress, stats) and the `persona-shrink` MCP proxy. The `crew` skill and its three compressed-output subagents were removed (T-0452): the built-in `Explore` agent and the main session cover them. `scripts/persona-switch.mjs` lets another skill switch character for a session and switch back (this is how `workhub`'s `strategist` puts on `ignis`); it writes the same session flag `/persona` does, which is what makes the switch survive the per-turn reminder. A character is treated as an identity rather than a costume: descriptions are first-person, the per-turn reminder names the character, and `core/boundaries.md` tells an agent to answer to that name — with one deliberate exception, that a sincere question about being an AI is answered honestly. The workhub app’s **Persona** tab reads these same characters and writes `persona.json`; it is always shown, and with no characters found it explains what is missing and hands over a paste-ready setup prompt instead of a character list. A character written by hand can also be deleted from that tab — confirmed, and to the recycle bin rather than unlinked; bundled ones are refused, since they would come back with the next plugin update. It also warns when a cached `genshijin` plugin is sitting alongside `persona`. Derived from genshijin (MIT). No vault or project-context dependency — install at either scope. In OpenCode the same styling arrives through `persona-plugin.ts` (first message the full block, later messages the one-liner), gated live on the plugin being enabled and `persona.json` resolving enabled; `/persona` switching stays Claude-side. Do not enable alongside the standalone genshijin plugin; both inject per-turn style instructions. Recommended rather than required: the Persona tab is the only thing that depends on it, and that tab is built to be shown with the plugin absent (T-0215) — nothing else in the app changes. |
| `stack-cloudflare` | Optional | user or project | Cloudflare (Workers, Pages, R2, D1) development helpers. |
| `stack-dnd-kit` | Optional | user or project | dnd-kit drag-and-drop UI helpers. |
| `stack-opencode` | Optional | user or project | OpenCode configuration and extension helpers. |
| `stack-react-router` | Optional | user or project | React Router / Remix helpers. |

`stack-*` plugins are toggled depending on the tech stack you are actually
working in. Leave them at user scope and switch them on and off from the
**Plugins** tab; reach for `--scope project` only when a stack belongs to one
repository and you never want its guidance anywhere else.

Adding a persona character is a `persona` concern, not a marketplace one: `/persona-new <id>` writes to `~/.claude/personas/<id>/character.md`, outside the
plugin directory, because plugins are unpacked per version and anything written
inside `plugins/persona/characters/` would not carry across an update.

## Setup summary

Per machine, once. `vault-template/.claude/settings.json` declares the
marketplace via `extraKnownMarketplaces` (GitHub `atman-33/workhub`) and
enables the default harness set at project scope — `workhub`, `engineering`
and `obsidian` (T-0303). A fresh vault therefore carries the marketplace plus
the default selection; anything beyond that is switched on per machine, not
per vault. Turn the remaining plugins on from the
app's **Plugins** tab or with `/plugin` inside a session. Switching on a
plugin that is not on disk yet runs `claude plugin install` at once, so its
contents are readable in the tab straight away; one that is already installed
only has `~/.claude/settings.json` edited. A plugin switched on some other way
(a vault template, a hand edit) shows an **Install** button until Claude Code
fetches it on the next launch. Either way, a session that is already running
needs `/reload-plugins` or a restart to use it.

The same setup can be done ahead of time from a terminal (no Claude Code
session needed), using the non-interactive `claude plugin` CLI:

```powershell
# one-time per machine: register the marketplace (user scope)
claude plugin marketplace add atman-33/workhub

# every install below is user scope, which is the default (no --scope flag)

# required
claude plugin install workhub@workhub-marketplace

# recommended
claude plugin install engineering@workhub-marketplace
claude plugin install persona@workhub-marketplace
claude plugin install obsidian@workhub-marketplace

# optional, as needed
claude plugin install claude-tooling@workhub-marketplace
claude plugin install mcp-serena@workhub-marketplace
claude plugin install mcp-context7@workhub-marketplace
claude plugin install authoring@workhub-marketplace
claude plugin install agent-ops@workhub-marketplace
claude plugin install zenn@workhub-marketplace
claude plugin install writing@workhub-marketplace
claude plugin install thinking@workhub-marketplace
claude plugin install team-ops@workhub-marketplace
claude plugin install team-comms@workhub-marketplace
claude plugin install stack-react-router@workhub-marketplace

# --scope project only for a plugin you want in one repository and nowhere else
claude plugin install stack-cloudflare@workhub-marketplace --scope project
```

### Migrating from `engineering` 0.26 and earlier

`engineering` used to register the `serena` and `context7` MCP servers itself.
From 0.27 it registers none, so a machine that had them through that plugin
loses both on the next update and has to enable the two new plugins to get them
back:

```powershell
claude plugin install mcp-serena@workhub-marketplace
claude plugin install mcp-context7@workhub-marketplace
```

Nothing else changes: the launchers moved unmodified, the server names are the
same, and `engineering`'s sub-agents work with or without them.

Re-run `claude plugin marketplace add atman-33/workhub` any time to pick up a
new plugin version (or use `claude plugin marketplace update
workhub-marketplace`). Toggle plugins for an existing vault with `/plugin`
inside a session, or by editing `.claude/settings.json` directly.

### One marketplace name, one source form

Never declare the same marketplace name in both source forms. Claude Code
accepts either the GitHub form (`{"source": "github", "repo":
"atman-33/workhub"}`) or the git URL form (`{"source": "git", "url":
"https://github.com/atman-33/workhub.git"}`), but if the name is registered
under one form in `~/.claude/settings.json` and under the other in
`~/.claude/plugins/known_marketplaces.json`, the marketplace is ignored
wholesale — every plugin it provides silently disappears.

Neither form is better than the other; only the mismatch breaks things. The
vault template declares the marketplace in the GitHub form, so register it the
same way at user scope — `claude plugin marketplace add atman-33/workhub` —
and never add it again as a `.git` URL.

The error messages do not point at the real cause. Symptoms look like:

```text
Plugin "workhub" not cached
Failed to update: Plugin "workhub" is not installed
```

To diagnose:

1. Run `claude plugin marketplace list` and check whether the marketplace is
   listed at all. If it is missing, this is the conflict.
2. Compare the `source` form for that name in `~/.claude/settings.json`
   (`extraKnownMarketplaces`) against `~/.claude/plugins/known_marketplaces.json`,
   and make them match.
3. While recovering, also check that the plugin still has an entry in
   `~/.claude/plugins/installed_plugins.json`, and whether
   `~/.claude/plugins/cache/<marketplace>/<plugin>/<version>/.orphaned_at`
   exists — the sweep adds that marker once it treats the cached plugin as an
   orphan.

## OpenCode

OpenCode cannot consume Claude Code plugins directly. The vault's
`.opencode/skills/` (and `.opencode/agent/`) is treated as a **generated
artifact**: sync scripts materialize skills from the enabled user-scope Claude
plugins and the vault-local `.claude/skills/` + `.claude/agents/`, record
hashes in a manifest, and a session-start reminder plugin reports drift
(missing / stale / diverged / orphan). Never hand-edit synced skills on the
OpenCode side; edit the plugin source here and re-sync. (The tooling lives in
`vault-template/.opencode/scripts/`, ported from workhub's predecessor
repository.)

Plugins are user-scope only, so there is no project allowlist: the template's
`.claude/settings.json` ships an empty `enabledPlugins`, and what an OpenCode
session sees is decided per machine. `/sync-claude-skills` mirrors only the
vault-local skills/agents into the vault's `.opencode/`; everything from
plugins comes through `/sync-claude-user-plugins`, which copies the harness
set — `workhub`, `engineering`, `obsidian`, `persona` (required +
recommended) — to the extent each is enabled in the user
`~/.claude/settings.json` `enabledPlugins`, into the global OpenCode
directories (`skills`, `command`, `agent`). The set is deliberately closed: a
skill syncs mechanically, but a plugin's hooks need a hand-written OpenCode
port, which exists solely for these four, so anything else stays Claude-only.
Switching a set member off in Claude Code removes it from OpenCode on the next
sync — run the user sync with `--prune` to delete its stranded copies. `node
.opencode/scripts/sync-claude-skills.mjs --prune` likewise deletes
manifest-tracked orphans on the vault-local side; hand-written targets the
manifest never recorded are left alone in both cases.
A sync copies only the skill folder, so a plugin's `scripts/` never reach
OpenCode. The `workhub` skills call `node "${CLAUDE_PLUGIN_ROOT}/scripts/task-cli.mjs"`
(and `comms-cli.mjs`), which Claude Code resolves and OpenCode does not.
`.opencode/plugins/plugin-root-env-plugin.ts` closes that gap through the
`shell.env` hook: every shell command OpenCode runs gets `CLAUDE_PLUGIN_ROOT`
pointing at the `workhub` plugin where Claude Code installed it
(`~/.claude/plugins/marketplaces/workhub-marketplace/plugins/workhub`;
`WORKHUB_PLUGIN_ROOT` overrides). A value already set wins, and a missing
plugin sets nothing. It covers `workhub` only: some skills of the other set
members (`engineering`'s guide skills, `persona-compress`) also reference
`CLAUDE_PLUGIN_ROOT`, and stay unresolved in OpenCode until someone needs them.


Migrating an older vault: enable the wanted plugins at user scope from the
app's Plugins tab (or `claude plugin install`), run the user-scope sync, then
run the vault-local sync with `--prune` to clear the old project-scope copies.
