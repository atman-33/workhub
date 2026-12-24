/**
 * English UI strings — the reference dictionary (T-0409).
 *
 * Every key the UI uses is defined here; `ja.ts` is typed against these keys,
 * and anything it leaves out falls back to the English text. Keys are flat and
 * dotted by area (`nav.tasks`, `settings.general.title`) so a string is found
 * by searching for its key. Interpolate with `{name}` placeholders.
 *
 * The areas translated after T-0409 keep their strings in their own pair of
 * files (`<area>.en.ts` / `<area>.ja.ts`) and are spread in below, so one
 * area can grow without touching another's lines. New areas follow that
 * pattern; the keys still share one flat namespace.
 */
import { projectsEn } from "./projects.en";
import { reposEn } from "./repos.en";
import { inboxEn } from "./inbox.en";
import { pluginsEn } from "./plugins.en";
import { miscEn } from "./misc.en";
import { scheduleEn } from "./schedule.en";
import { mindmapEn } from "./mindmap.en";
import { diagramEn } from "./diagram.en";
import { graphEn } from "./graph.en";
import { docsEn } from "./docs.en";
import { musicEn } from "./music.en";
import { timerEn } from "./timer.en";
import { voiceEn } from "./voice.en";
import { clipsEn } from "./clips.en";
import { inkEn } from "./ink.en";
import { personaEn } from "./persona.en";
import { helpEn } from "./help.en";

export const en = {
  "app.windowTitle": "workhub — All-in-one Dev Hub",

  "common.cancel": "Cancel",
  "common.save": "Save",
  "common.delete": "Delete",
  "common.close": "Close",
  "common.dismiss": "Dismiss",
  "common.later": "Later",
  "common.edit": "Edit",
  "common.add": "Add",
  "common.remove": "Remove",
  "common.copy": "Copy",
  "common.copied": "Copied",
  "common.search": "Search",
  "common.loading": "Loading…",
  "common.retry": "Retry",
  "common.refresh": "Refresh",
  "common.none": "None",
  "common.confirm": "Confirm",
  "common.optional": "Optional",
  "common.open": "Open",
  "common.today": "Today",
  "common.create": "Create",

  // Nav
  "nav.tasks": "Tasks",
  "nav.projects": "Projects",
  "nav.repos": "Repos",
  "nav.schedule": "Schedule",
  "nav.diagrams": "Diagrams",
  "nav.mindmap": "Mindmap",
  "nav.docs": "Docs",
  "nav.inbox": "Inbox",
  "nav.music": "Music",
  "nav.timer": "Timer",
  "nav.voice": "Voice",
  "nav.clips": "Clips",
  "nav.ink": "Ink",
  "nav.persona": "Persona",
  "nav.plugins": "Plugins",
  "nav.help": "Help",
  "nav.moreTabs": "More tabs",
  "nav.hideTab": "Hide {tab}",
  "nav.hideTabLast": "Hide {tab} (the last visible tab)",
  "nav.hiddenTabs": "Hidden tabs",
  "nav.showTab": "Show {tab}",
  "nav.resetTabs": "Reset tab order and visibility",
  "nav.quickSwitch.title": "Go to tab",
  "nav.quickSwitch.description": "Type a tab name to jump to it",
  "nav.quickSwitch.placeholder": "Go to tab...",
  "nav.quickSwitch.empty": "No matching tab.",
  "nav.quickSwitch.hidden": "hidden",
  "nav.zoomAria": "App zoom {percent} percent, open zoom controls",
  "nav.zoomOut": "Zoom out",
  "nav.zoomIn": "Zoom in",
  "nav.zoomSliderAria": "App zoom",
  "nav.zoomReset": "Reset",
  "nav.settingsAria": "Settings",

  // Banners
  "banner.update.available": "New version {tag} is available (current v{version})",
  "banner.update.action": "Update & restart",
  "banner.update.downloading": "downloading {tag}…",
  "banner.update.installed": "✓ Update installed",
  "banner.update.restartNow": "Restart now",
  "banner.update.failed": "update failed: {error}",

  "banner.memorySetup.text": "Long-term memory is not set up on this machine.",
  "banner.memorySetup.prefix": "Run the",
  "banner.memorySetup.suffix": "skill in a Claude Code session on the vault to enable it.",
  "banner.memorySetup.dontShowAgain": "Don't show again",

  "banner.plugin.marketplaceNotReady":
    "The workhub marketplace is not ready, so the plugin version cannot be checked",
  "banner.plugin.missing": "The workhub plugin is switched off — task launches and AI edits need it",
  "banner.plugin.outdated": "workhub plugin {installed} → {latest} is available",
  "banner.plugin.takesEffect": "Takes effect in the next Claude Code session",
  "banner.plugin.enabling": "Enabling…",
  "banner.plugin.enable": "Enable",
  "banner.plugin.updating": "Updating…",
  "banner.plugin.update": "Update",

  "banner.breaking.whatChanged": "What changed",
  "banner.breaking.filedNotice": "Filed {id} — open it from the board",
  "banner.breaking.introducedIn": "Introduced in workhub {version}",
  "banner.breaking.blockedPlugin":
    "The migration lives in a plugin this machine does not have yet: {blockers}. Update it first — filing the task now would point an agent at a skill that is not there.",
  "banner.breaking.filedDialog":
    "Filed {id}. Launch it from the task board; it asks for your approval before it moves anything.",
  "banner.breaking.stopShowing": "Stop showing this for this vault",
  "banner.breaking.markAsDone": "Mark as done",
  "banner.breaking.copyPrompt": "Copy prompt",
  "banner.breaking.filing": "Filing…",
  "banner.breaking.createTask": "Create task",

  "template.state.added": "added",
  "template.state.update": "update",
  "template.state.conflict": "conflict",
  "template.state.upToDate": "up to date",
  "template.autoApplied.updatedOne": "Updated 1 vault template file",
  "template.autoApplied.updatedOther": "Updated {count} vault template files",
  "template.autoApplied.hide": "Hide",
  "template.autoApplied.details": "Details",
  "template.update.findingsOne": "Vault template has 1 update",
  "template.update.findingsOther": "Vault template has {count} updates",
  "template.update.review": "Review",
  "template.update.title": "Vault template updates",
  "template.update.description": "Choose which files to update from the bundled vault template.",
  "template.update.conflictWarning":
    "You edited this file and the template also changed it. Choose how to resolve it — check the diff first if you are unsure what your copy contains.",
  "template.update.removedTitle": "No longer in the template",
  "template.update.removedDescription":
    "The template stopped shipping these and your copies are still byte-identical to what it shipped, so removing them loses nothing you wrote. Anything you edited is not listed here and is never touched. Folders are left in place. To keep a file and stop being asked about it, press Keep beside it.",
  "template.update.removeBadge": "remove",
  "template.update.keep": "Keep",
  "template.update.updateAll": "Update all to latest",
  "template.update.apply": "Apply selected",
  "template.update.updating": "Updating…",
  "template.update.confirmTitle": "Update all to latest?",
  "template.update.confirmDescription":
    "Conflicting files will be overwritten with the template (previous content is kept as .bak next to each file). Files that are no longer in the template will be deleted and cannot be restored. Press “Update all” to continue.",
  "template.update.confirmLabel": "Update all",
  "template.update.resolutionKeep": "Keep mine",
  "template.update.resolutionOverwrite": "Replace with template (backup .bak)",
  "template.update.resolutionAria": "Resolution for {path}",
  "template.update.hideDiff": "Hide diff",
  "template.update.showDiff": "Show diff",
  "template.update.diffFailed": "diff failed — {error}",

  "task.priority.low": "Low",
  "task.priority.medium": "Medium",
  "task.priority.high": "High",
  "task.priority.cycleHint": "Click to change priority",

  "task.blocked.label": "Blocked",
  "task.blocked.clickToEdit": "Click to edit the reason",

  "task.dependency.waiting": "Waiting on {ids}",
  "task.dependency.waitingTooltip": "Cannot start until these tasks reach Review or Done:",
  "task.dependency.startTitle": "Predecessor tasks have not reached Review",
  "task.dependency.startDescription":
    "{id} depends on tasks that have not reached Review or Done yet. Starting it now skips that order.",
  "task.dependency.startAnyway": "Start anyway",

  "task.blockedDialog.editTitle": "Edit blocked reason",
  "task.blockedDialog.markTitle": "Mark as blocked",
  "task.blockedDialog.editDescription": "What is this task waiting on?",
  "task.blockedDialog.markDescription":
    "What is this task waiting on? The wait is counted from today.",
  "task.blockedDialog.placeholder": "e.g. vendor quote, review from Sato",

  "task.status.todo": "Todo",
  "task.status.doing": "Doing",
  "task.status.review": "Review",
  "task.status.done": "Done",
  "task.status.inbox": "Inbox",

  "task.list.empty": "No tasks match the current filter.",
  "task.list.archivedBadge": "archived",
  "task.archive.shown": "Showing {shown} of {total} archived",
  "task.archive.more": "Show 50 more",
  "task.archive.all": "Show all",
  "task.list.planRecorded": "Plan recorded",
  "task.list.editBlockedReason": "Edit blocked reason…",
  "task.list.markBlocked": "Mark as blocked…",
  "task.list.unblock": "Unblock",
  "task.list.unarchive": "Unarchive",
  "task.list.openBacklogItem": "Open backlog item in Obsidian",
  "task.list.archive": "Archive",
  "task.list.deleteEllipsis": "Delete…",

  "task.terminal.settingsHint": "Terminal settings",
  "task.terminal.embedLabel": "Embed terminal",
  "task.terminal.embedDescription":
    "Show herdr inside the app instead of launching an external window. Off hides the Terminal toggle beside this button.",
  "task.kanban.completeAllReview": "Mark all Review tasks as Done",
  "task.kanban.archiveAllDone": "Archive all Done tasks",

  "task.assignee.me": "Me",
  "task.assignee.claudeCode": "Claude Code",
  "task.assignee.opencode": "OpenCode",

  "task.toolbar.newTask": "New task",
  "task.toolbar.initializing": "Initializing…",
  "task.toolbar.initVault": "Init vault",
  "task.toolbar.initVaultTooltip":
    "Copy the default vault template into the configured vault folder. Existing files are never overwritten.",
  "task.toolbar.allStatuses": "All statuses",
  "task.toolbar.allAssignees": "All assignees",
  "task.toolbar.allProjects": "All projects",
  "task.toolbar.noProject": "No project set",
  "task.toolbar.allTags": "All tags",
  "task.toolbar.searchPlaceholder": "Search tasks…",
  "task.toolbar.searchClear": "Clear search",
  "task.toolbar.filters": "Filters",
  "task.toolbar.filtersReset": "Reset filters",
  "task.toolbar.more": "More",
  "task.toolbar.blockedAny": "Blocked: any",
  "task.toolbar.blockedOnly": "Blocked only",
  "task.toolbar.notBlocked": "Not blocked",
  "task.toolbar.dependencyAny": "Dependencies: any",
  "task.toolbar.dependencyWaiting": "Waiting on tasks",
  "task.toolbar.dependencyReady": "Ready to start",
  "task.toolbar.blockedHintStale": "{count} blocked · {stale} waiting a week or more",
  "task.toolbar.blockedHint": "{count} blocked",
  "task.toolbar.hideArchived": "Hide archived tasks",
  "task.toolbar.showArchived": "Show archived tasks",
  "task.toolbar.archivedLabel": "Archived",
  "task.toolbar.recurringHint": "Rules that put a task on the board on their own schedule",
  "task.toolbar.recurring": "Recurring",
  "task.toolbar.terminalHint": "Toggle the embedded terminal (herdr)",
  "task.toolbar.terminal": "Terminal",
  "task.toolbar.list": "List",
  "task.kanban.noProject": "(no project)",
  "task.kanban.laneSummary": "{count} tasks · {doing} doing",
  "task.toolbar.groupByProject": "By project",
  "task.toolbar.groupByProjectHint": "Split the board into one row per project",
  "task.confirm.moveProjectTitle": "Change project",
  "task.confirm.moveProjectDescription": "Move \"{id} {title}\" from \"{from}\" to \"{to}\"? Its backlog item link will be cleared.",
  "task.confirm.moveProjectConfirm": "Move",
  "task.toolbar.kanban": "Kanban",

  "task.footer.summary": "{total} tasks · {shown} shown",

  "task.setupPending.text": "This vault is not set up yet.",
  "task.setupPending.detail":
    "The template, the marketplace and the workhub plugin are still outstanding.",
  "task.setupPending.resume": "Resume setup",

  "task.empty.noVaultTitle": "No task vault configured",
  "task.empty.vaultNotFoundTitle": "Configured vault not found",
  "task.empty.noVaultDescription":
    "Tasks are stored as Markdown files in a dedicated Obsidian vault. Choose an existing vault folder or an empty one to initialize.",
  "task.empty.vaultNotFoundDescription": "The configured vault folder no longer exists: {path}",
  "task.empty.chooseFolder": "Choose vault folder",
  "task.empty.chooseFolderDialogTitle": "Choose or create a vault folder",

  "task.confirm.deleteTitle": "Delete task",
  "task.confirm.deleteDescription": "Move \"{id} {title}\" to the recycle bin?",
  "task.confirm.completeReviewDescriptionOne": "Mark the 1 task in the Review column as Done?",
  "task.confirm.completeReviewDescriptionOther": "Mark all {count} tasks in the Review column as Done?",
  "task.confirm.completeReviewConfirm": "Mark Done",
  "task.confirm.archiveDoneDescriptionOne": "Archive the 1 task in the Done column?",
  "task.confirm.archiveDoneDescriptionOther": "Archive all {count} tasks in the Done column?",

  "task.msg.loadFailed": "Failed to load tasks — {error}",
  "task.msg.vaultCheckFailed": "Vault check failed — {error}",
  "task.msg.vaultInitialized": "Vault initialized",
  "task.msg.vaultInitFailed": "Vault initialization failed — {error}",
  "task.msg.launchFailed": "Agent launch failed — {error}",
  "task.msg.copiedPrompt": "Copied prompt for {id}",
  "task.msg.copyFailed": "Copy prompt failed — {error}",
  "task.msg.sendFailed": "Send to Claude Desktop failed — {error}",
  "task.msg.openObsidianFailed": "Open in Obsidian failed — {error}",
  "task.msg.openBacklogFailed": "Open backlog item failed — {error}",
  "task.msg.updateFailed": "Update failed — {error}",
  "task.msg.deleted": "Deleted {id} (moved to recycle bin)",
  "task.msg.deleteFailed": "Delete failed — {error}",
  "task.msg.openEditorFailed": "Could not open the task editor — {error}",

  "taskEditor.msg.loadSettingsFailed": "Could not load settings — {error}",
  "taskEditor.msg.createFailed": "Create failed — {error}",
  "taskEditor.msg.autoSaveFailed": "Auto-save failed — {error}",

  "taskEditor.windowTitle": "workhub — task editor",
  "taskEditor.header.editTask": "{id} — Edit task",
  "taskEditor.field.title": "Title",
  "taskEditor.field.titlePlaceholder": "Task title",
  "taskEditor.field.status": "Status",
  "taskEditor.field.assignee": "Assignee",
  "taskEditor.field.model": "Model (AI launches)",
  "taskEditor.field.modelPlaceholderMe": "n/a for me",
  "taskEditor.field.modelPlaceholderAgent": "agent default",
  "taskEditor.field.confirm": "Confirm",
  "taskEditor.field.confirmHint":
    "Agent gives its opinion, drafts a plan, and waits for your approval before executing.",
  "taskEditor.toggle.on": "ON",
  "taskEditor.toggle.off": "OFF",
  "taskEditor.field.worktree": "Worktree",
  "taskEditor.field.worktreeHint":
    "Agent works in a dedicated worktree so parallel tasks don't collide.",
  "taskEditor.field.project": "Project",
  "taskEditor.project.none": "No project",
  "taskEditor.project.placeholder": "vault project",
  "taskEditor.project.empty": "No vault projects. Create one in the Projects tab.",
  "taskEditor.project.unregistered": "{project} is not a vault project",
  "taskEditor.field.backlogItem": "Backlog item",
  "taskEditor.backlog.createHint": "Create a new backlog item in this project",
  "taskEditor.backlog.createAria": "Create new backlog item",
  "taskEditor.backlog.none": "No item",
  "taskEditor.backlog.placeholder": "backlog item",
  "taskEditor.backlog.empty": "No backlog items in {project}.",
  "taskEditor.backlog.unknown": "{backlog} is not an item in {project}",
  "taskEditor.backlog.newItemPlaceholder": "title of a new item",
  "taskEditor.optional.label": "Optional",
  "taskEditor.optional.setAria": "optional details set",
  "taskEditor.field.scheduled": "Scheduled start",
  "taskEditor.field.scheduledPlaceholder": "Pick date & time",
  "taskEditor.field.duration": "Duration (min)",
  "taskEditor.field.due": "Due",
  "taskEditor.field.tags": "Tags (comma separated)",
  "taskEditor.field.tagsPlaceholder": "feature, bug",
  "taskEditor.field.dependsOn": "Depends on",
  "taskEditor.field.dependsOnDescription":
    "Tasks that must reach Review or Done before this one can start. Clears by itself when they do.",
  "taskEditor.field.dependsOnAdd": "Add a predecessor…",
  "taskEditor.field.dependsOnEmpty": "No task to add (loops are excluded)",
  "taskEditor.field.dependsOnRemove": "Remove {id}",
  "taskEditor.field.dependsOnUnknown": "not found",
  "taskEditor.field.blocked": "Blocked",
  "taskEditor.field.blockedDescription":
    "Waiting on someone else. The task keeps its status; the board shows how long it has been waiting.",
  "taskEditor.field.waitingOn": "Waiting on",
  "taskEditor.field.blockedSince": "Blocked since",
  "taskEditor.description.placeholder":
    "Task description — this is the prompt context handed to AI agents.",
  "taskEditor.description.clickToEdit": "Click to edit",
  "taskEditor.footer.createAndOpen": "Create & edit in Obsidian",

  "quickCapture.windowTitle": "workhub — quick capture",
  "quickCapture.header.title": "Quick capture",
  "quickCapture.field.titlePlaceholder": "Task title",
  "quickCapture.project.none": "No project",
  "quickCapture.description.placeholder":
    "Description (a copied Slack / PR / monday link is pasted here)",
  "quickCapture.clearDescriptionAria": "Clear description",
  "quickCapture.pasteClipboard": "Paste clipboard ({count} chars)",
  "quickCapture.saving": "Saving…",
  "quickCapture.saveToInbox": "Save to inbox",
  "quickCapture.footer.hint": "Ctrl+Enter to save · Esc to close",
  "quickCapture.msg.noVault": "Tasks vault is not configured — set it in workhub Settings.",
  "quickCapture.notify.title": "Task created: {id}",

  "settings.title": "Settings",
  "settings.description":
    "The vault this app works in, how the app behaves, and how it launches AI agents. Settings a single tab owns live in that tab.",
  "settings.vaultFolder.label": "Vault folder",
  "settings.vaultFolder.placeholder": "C:/obsidian/workhub-vault",
  "settings.vaultFolder.chooseDialogTitle": "Choose vault folder",
  "settings.tab.general": "General",
  "settings.tab.agents": "Agents",

  "settings.general.theme.title": "Theme",
  "settings.general.theme.light": "Light",
  "settings.general.theme.dark": "Dark",
  "settings.general.theme.system": "Follow system",
  "settings.general.theme.description":
    "Color theme of the app. Applies right away on this machine, in every window; it is not part of the vault.",
  "settings.general.language.title": "Display language",
  "settings.general.language.description":
    "Language the app's screens are shown in, including the schedule calendar and its HTML export. Screens not yet translated stay in English. Display only — nothing written to your notes is translated.",
  "settings.general.workHours.title": "Working hours",
  "settings.general.workHours.description":
    "Default start and end of your workday (HH:MM–HH:MM), used by the Today timeline to highlight free slots. You can still override a single day with `hours: HH:MM-HH:MM` in `daily-schedule/YYYY-MM-DD.md`.",
  "settings.general.startup.title": "Startup",
  "settings.general.startup.autostart": "Start workhub when I sign in to Windows",
  "settings.general.startup.autostartDescription":
    "Starts minimized, so global hotkeys, the vault watcher and the tidy routine are running without a window in your way. Open it from the taskbar when you need it.",
  "settings.general.startupChecks.title": "Startup checks",
  "settings.general.startupChecks.checkUpdates": "Check for app updates",
  "settings.general.startupChecks.checkTemplate": "Check for vault template updates",
  "settings.general.startupChecks.autoApply": "Apply safe template updates without asking",
  "settings.general.startupChecks.autoApplyDescription":
    "New files and files you have not edited are updated silently. Files you edited yourself still ask before anything is changed.",
  "settings.general.features.title": "Features",
  "settings.general.features.inkNotePrefix":
    "Screen annotation (double-press and hold Alt to draw) is configured in the",
  "settings.general.features.inkNoteSuffix": "tab, next to the captures it saves.",
  "settings.general.features.quickCapture":
    "Quick capture (hotkey turns the clipboard into an inbox task)",
  "settings.general.features.quickCaptureHotkeyLabel": "Quick capture hotkey",
  "settings.general.appUpdate.title": "App update",
  "settings.general.appUpdate.currentVersion": "Current version: v{version}",
  "settings.general.appUpdate.checking": "Checking…",
  "settings.general.appUpdate.check": "Check for updates",
  "settings.general.appUpdate.installed": "Update installed",
  "settings.general.appUpdate.newVersion": "New version {tag} is available",
  "settings.general.appUpdate.downloading": "Downloading…",
  "settings.general.appUpdate.downloadInstall": "Download & install",
  "settings.general.appUpdate.upToDate": "You are up to date.",
  "settings.general.appUpdate.failed": "Update failed: {error}",
  "settings.general.appUpdate.checkFailed": "Could not check for updates: {error}",

  "settings.agents.introPrefix":
    "How workhub launches an agent for a task, and what it hands one. Command templates take",
  "settings.agents.introSuffix":
    "in place of the project path. The commands that open a repository in VS Code or a terminal belong to the Repos tab and are set there.",
  "settings.agents.claudeCodeCommand": "Claude Code command",
  "settings.agents.opencodeCommand": "OpenCode command",
  "settings.agents.herdrCheckbox": "Open AI tasks in a fresh herdr workspace",
  "settings.agents.herdrCommand": "herdr command",
  "settings.agents.worktreeRoot": "Worktree root",
  "settings.agents.claudeDesktop.label": "Send to Claude Desktop",
  "settings.agents.claudeDesktop.description":
    "What the Claude Desktop button on a task opens. A code session runs in the vault and carries the same prompt a terminal launch does, so skills like task-start and task-report work. A chat has no skills or vault access and receives the task's Description instead — for consulting, not for working the task. Claude Desktop asks you to confirm the folder the first time.",
  "settings.agents.claudeDesktop.modeCode": "Code session (vault as folder)",
  "settings.agents.claudeDesktop.modeChat": "Chat (consultation only)",
  "settings.agents.language.label": "Language",
  "settings.agents.language.description":
    "Language AI agents reply to you in, and write a task's Plan and Results and the tasks an automatic vault tidy creates in. Never affects code, comments, or commit messages.",
  "settings.agents.remindEveryTurn.label": "Remind the agent every turn",
  "settings.agents.remindEveryTurn.description":
    "Injects a one-line reminder of the Language setting into every prompt, in both Claude Code and OpenCode — static instructions alone were not enough to stop a session drifting into English mid-way.",
  "settings.agents.worktreeGuard.label": "Worktree guard",
  "settings.agents.worktreeGuard.description":
    "When on, Claude Code asks you before an agent creates a git worktree for a task that does not set `worktree: true`. Off by default, since the prompt stalls unattended runs such as a task chain.",
  "settings.agents.customPrompt.label": "Custom prompt",
  "settings.agents.customPrompt.description":
    "Appended to the end of every task prompt, both when launching an agent and when copying the prompt. Line breaks are collapsed into spaces unless the copy below keeps them.",
  "settings.agents.customPrompt.placeholder": "e.g. Respond to me in Japanese.",
  "settings.agents.lineBreaks.label": "Line breaks in copied prompt",
  "settings.agents.lineBreaks.description":
    "Copy prompt puts each instruction on its own line. Off copies it as one line. Launching an agent always uses one line — a command line cannot carry a break.",
  "settings.agents.memory.title": "Long-term memory",
  "settings.agents.memory.claudeCode": "Enabled in Claude Code sessions",
  "settings.agents.memory.opencode": "Enabled in OpenCode sessions",
  "settings.agents.memory.notifyStartup":
    "Notify at startup when it is not set up on this machine",
  "settings.agents.secretary.title": "Secretary agent",
  "settings.agents.secretary.checkbox": "Consult the secretary before asking me",
  "settings.agents.secretary.descriptionPrefix": "Agents check your decision policy (",
  "settings.agents.secretary.descriptionMid":
    ") through a secretary subagent and file what it cannot decide into",
  "settings.agents.secretary.descriptionSuffix":
    "instead of interrupting you. Consulting costs tokens, so this is off by default; turn it on to enable it in both Claude Code and OpenCode sessions. With it off, agents still read the policy and still bring you a recommended answer — they just ask you directly.",

  "settings.footer.saveFailed": "Save failed: {error}",
  "settings.footer.resetToDefaults": "Reset to defaults",
  "settings.footer.saving": "Saving…",

  // Areas kept in their own files (T-0423).
  ...projectsEn,
  ...reposEn,
  ...inboxEn,
  ...pluginsEn,
  ...miscEn,
  ...scheduleEn,
  ...mindmapEn,
  ...diagramEn,
  ...graphEn,
  ...docsEn,
  ...musicEn,
  ...timerEn,
  ...voiceEn,
  ...clipsEn,
  ...inkEn,
  ...personaEn,
  ...helpEn,
} as const;

export type MessageKey = keyof typeof en;
