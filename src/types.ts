export interface Project {
  path: string;
  name: string;
  tags: string;
  favorite: boolean;
  notes: string;
  last_opened: number | null;
  /** Extra branches always shown in this repo's git graph, beyond the
   * dynamically-computed defaults (HEAD, the default branch, and their
   * upstreams). Machine-local, alongside `favorite` (T-0408). */
  graph_branches: string[];
  /** Show every ref in the git graph (`git log --all`) instead of the
   * default/extra ref set. */
  graph_show_all: boolean;
}

export interface Preset {
  name: string;
  paths: string[];
}

export interface Settings {
  vscode_cmd: string;
  terminal_cmd: string;
  agent_cmd: string;
  opencode_cmd: string;
  use_herdr: boolean;
  herdr_cmd: string;
  /** Start workhub when the user signs in to Windows (T-0258). Machine-local:
   * it is backed by a registry entry holding this install's exe path. */
  autostart: boolean;
  check_updates: boolean;
  /** Check the vault template for updates against the current vault on
   * startup (T-0061). */
  check_template_updates: boolean;
  /** Apply the vault template updates that cannot destroy user content
   * (missing files, and files still identical to the last-applied baseline)
   * without asking (T-0196). Conflicting files always keep asking. */
  auto_apply_template_updates: boolean;
  /** Notify on startup when the long-term memory engine is not set up on
   * this machine (T-0060). The notice points at the memory-setup skill. */
  check_memory_setup: boolean;
  /** Long-term memory hooks in Claude Code sessions (capture + inject). */
  memory_claude_code: boolean;
  /** Long-term memory adapter in OpenCode sessions (capture + inject). */
  memory_opencode: boolean;
  /** Secretary agent (T-0154): agents consult a `secretary` subagent before
   * interrupting the owner, and file what it escalates into `_ai/comms/`.
   * Off by default — consulting a subagent costs tokens (T-0158). */
  secretary_enabled: boolean;
  /** Screen-annotation overlay (double-press-and-hold Alt to draw). */
  ink_enabled: boolean;
  /** Where Alt+C writes captures; empty = the vault's `attachments/ink/`. */
  ink_dir: string;
  vault_path: string | null;
  /** Root dir for task worktrees, laid out as `<root>/<task-id>/<repo-name>`. */
  worktree_root: string;
  /** Show the herdr client in an embedded terminal panel (xterm.js + ConPTY)
   * in the Tasks view instead of an external Windows Terminal window. */
  terminal_embed: boolean;
  /** Quick capture: global hotkey opens a small window that creates an inbox
   * task from the clipboard. */
  quick_capture_enabled: boolean;
  /** Preferred quick-capture hotkey; fallbacks are tried if taken. */
  quick_capture_shortcut: string;
  /** Last quick-capture window rect (managed by the backend; round-tripped
   * here so saving settings doesn't wipe it). */
  quick_capture_rect: WindowRect | null;
  /** Last ink preview window size (managed by the backend; round-tripped
   * here so saving settings doesn't wipe it). */
  ink_preview_rect: WindowRect | null;
  /** Last task-editor window size (managed by the backend; round-tripped here
   * so saving settings doesn't wipe it). */
  task_editor_rect: WindowRect | null;
  /** Whether the task editor window was maximized when last closed (managed
   * by the backend; round-tripped here so saving settings doesn't wipe it). */
  task_editor_maximized: boolean;
  /** Where the main window was left: position in physical pixels, size in
   * logical pixels (managed by the backend; round-tripped here so saving
   * settings doesn't wipe it). */
  main_window_rect: MainWindowRect | null;
  /** Whether the main window was maximized when last seen (managed by the
   * backend; round-tripped here like the rect above). */
  main_window_maximized: boolean;
  /** Voice input: global hotkey toggles local speech-to-text dictation,
   * pasted into whatever app has focus. */
  voice_enabled: boolean;
  /** Preferred voice-input hotkey; a fallback is tried if taken. */
  voice_hotkey: string;
  /** Whisper ggml model used for transcription: "tiny" | "base" | "small". */
  voice_model: string;
  /** Transcription language: "auto" or an ISO code (e.g. "en", "ja"). */
  voice_language: string;
  /** Last dragged position of the voice indicator window (physical pixels,
   * top-left; managed by the backend, round-tripped here so saving settings
   * doesn't wipe it). */
  voice_indicator_placement: "caret" | "fixed";
  voice_indicator_position: [number, number] | null;
  /** Voice meeting: also capture system output audio (the other side's
   * voice) via WASAPI loopback. Machine-local: an audio device capability
   * of this PC. */
  voice_system_audio: boolean;
  /** Clips: a clibor-style snippet picker opened by a double-tapped modifier,
   * pasting the picked snippet into the app that had focus. */
  clips_enabled: boolean;
  /** Which gesture opens the picker: "ctrl-double" | "shift-double" | "off".
   * Alt is deliberately not offered — the ink overlay owns it. */
  clips_gesture: string;
  /** Last clips popup window rect (managed by the backend; round-tripped here
   * so saving settings doesn't wipe it). */
  clips_rect: WindowRect | null;
  /** Language AI agents reply in, and write the task file's `## Plan` and
   * `## Results` sections in: "en" | "ja". Injected into every agent turn
   * when `response_language_inject` is on — never affects code, comments,
   * commit messages, or other repository artifacts. Renamed from
   * `task_language` (T-0388). */
  language: string;
  /** Whether the language above is reminded to the agent every turn, in both
   * Claude Code and OpenCode (T-0388). */
  response_language_inject: boolean;
  /** Whether the worktree guard hook asks the owner before an agent creates a
   * git worktree the task did not ask for. Off by default. */
  worktree_guard: boolean;
  /** Free-form instructions appended to every agent prompt (launch and copy
   * alike). Empty = nothing appended; whitespace is normalized by the backend
   * so the prompt survives being quoted into a one-line command — except in a
   * multiline copy, which keeps the line breaks as written. */
  custom_prompt: string;
  /** Whether "copy prompt" puts each instruction on its own line. Only the
   * clipboard copy is affected — a launch command line and the Claude Desktop
   * URL stay single-line, since a newline there truncates the command. */
  prompt_copy_multiline: boolean;
  /** What "send to Claude Desktop" opens: "code" = a Claude Code session
   * rooted at the vault (same prompt a terminal launch uses), "chat" = a plain
   * chat with the task's Description (no skills, consultation only). */
  claude_desktop_mode: string;
  /** Built-in vault-tidy routine (files stale inbox notes, refreshes the
   * tasks/archive index via a headless agent). */
  tidy: TidySettings;
  /** Agent CLI used for AI diagram edits (every kind): "claude-code" | "opencode". */
  diagram_assignee: string;
  /** Model passed to that agent via --model; empty = the agent's default. */
  diagram_model: string;
  /** Default AI diagram edits to confirm-first (show the diff) instead of
   * applying immediately. */
  diagram_confirm: boolean;
  /** Seconds between automatic meeting structurings; 0 = off. Vault-scoped. */
  meeting_struct_interval_secs: number;
  /** Agent CLI used for meeting structuring: "claude-code" | "opencode". */
  meeting_struct_assignee: string;
  /** Model passed to that agent via --model; empty = the agent's default. */
  meeting_struct_model: string;
  /** Vault-relative folder for meeting files (transcript, minutes, run logs);
   * default voice/meetings. Vault-scoped. Empty or unsafe values fall back
   * to the legacy ~/.workhub/meetings. Managed from the Voice tab's meeting
   * panel, not from the Settings dialog. */
  voice_meetings_dir: string;
  /** Default HTML export destination; empty = the project's `attachments/`. */
  schedule_export_dir: string;
  /** App UI display language: "en" | "ja" (T-0409). Also drives the schedule
   * calendar and its HTML export (it replaced `schedule_locale`). Display
   * only — nothing written to a file is localized. Vault-scoped. */
  ui_locale: string;
  /** Top-bar tab keys in the owner's order, hidden ones included; empty =
   * built-in order (T-0684). Vault-scoped. */
  tab_order: string[];
  /** Top-bar tabs the owner hid (T-0684). Still reachable via Ctrl+K.
   * Vault-scoped. */
  hidden_tabs: string[];
  /** Diagrams-tab side panels the owner hid, as `<kind>:<left|right>` entries
   * (T-0686). A panel is open unless listed. Vault-scoped. */
  diagram_hidden_panels: string[];
  /** Kinds whose group header in the Diagrams list is collapsed (T-0701), by
   * kind key. Vault-scoped. */
  diagram_collapsed_kinds: string[];
  /** Order of notes within a Diagrams list group (T-0701): newest first or by
   * name. Vault-scoped. */
  diagram_list_sort: "updated" | "name";
  /** Recurring task rules (T-0110). Evaluated in the frontend, which owns the
   * local-time calendar arithmetic; the backend only persists them. */
  recurring: RecurringRule[];
  /** Document roots browsed read-only by the Docs tab (T-0259) — typically a
   * Google Drive share the team keeps its Markdown in. Vault-scoped: a shared
   * drive is a value the team agreed on, not a property of this PC. Managed
   * from the Docs tab itself, not from the Settings dialog. */
  docs_roots: DocsRoot[];
  /**
   * Breaking-change notice ids this vault has been brought through (T-0377).
   * Vault-scoped: it records that the *vault* was dealt with, not that a
   * person read something, so a second machine cloning an already-migrated
   * vault is not warned about a move that happened months ago.
   */
  notices_read: string[];
  /** PlantUML server the Docs tab renders ```plantuml fences with (T-0279);
   * "" (the default) leaves them as code, since rendering sends the diagram
   * source to that server. Vault-scoped with `docs_roots`. Managed from the
   * Docs tab. */
  docs_plantuml_server: string;
  /** Folders and files starred in the Docs tab's Shortcuts section (T-0276),
   * in the order they are shown. Vault-scoped with `docs_roots`, whose paths
   * they point into. Managed from the Docs tab. */
  docs_shortcuts: DocsShortcut[];
  /** Whether the Docs tab splits its sidebar into a folder tree and a file
   * list (T-0276). Off - the default - it is one tree holding both.
   * Vault-scoped. Managed from the Docs tab. */
  docs_list_pane: boolean;
  /** Whether the Docs tab loads images from `https:` URLs (T-0329). Off -
   * the default - an external image reads as unreadable: fetching one
   * announces the read to whoever serves it. Vault-scoped. Managed from the
   * Docs tab. */
  docs_allow_remote_images: boolean;
  /** Whether the Docs tab lists dot-folders and dot-files (T-0394). Off -
   * the default - they are hidden; desktop.ini is hidden either way.
   * Vault-scoped. Managed from the Docs tab. */
  docs_show_hidden: boolean;
  /** Daily working hours (`HH:MM-HH:MM`, default `"09:00-18:00"`), used by the
   * timeline view to compute free slots. Vault-scoped (T-1849). */
  work_hours: string;
}

/** One entry in the Docs tab's Shortcuts section (T-0276). A shortcut is its
 * path: there is no id to keep in step. */
export interface DocsShortcut {
  /** Absolute path inside a registered root, forward slashes. */
  path: string;
  /** Whether it points at a folder; stored so the row draws the right icon
   * without touching a share that is offline. */
  is_dir: boolean;
}

/** One registered document root (T-0259). */
export interface DocsRoot {
  /** Stable id (`D-001`), never reused — it is how a root is addressed across
   * an edit that changes both its name and its path. */
  id: string;
  /** Display name; empty = show the path. */
  name: string;
  /** The registered folder. */
  path: string;
}

/** A document root as the Docs tab renders it. */
export interface DocsRootStatus {
  id: string;
  name: string;
  /** The registered folder, recorded in the vault. */
  path: string;
  /** False when the folder is missing on this machine. */
  available: boolean;
}

/**
 * A figure lifted out of a Docs preview into a viewer window (T-0279): a
 * rendered mermaid diagram's SVG markup, or an image as a `data:` URI.
 */
export interface DocsFigure {
  type: "svg" | "image";
  content: string;
  /** What the figure is — the image's alt text, or "Mermaid diagram". */
  title: string;
}

/**
 * What a Docs viewer window shows (T-0279) — handed to the backend by the tab
 * and read back by the window. Opaque to Rust, which only reads `title`.
 */
export type DocsViewerPayload =
  | { kind: "doc"; title: string; path: string }
  | { kind: "figure"; title: string; figure: DocsFigure };

/** One row in the Docs tree: a folder, or a file. */
export interface DocsEntry {
  /** Absolute path, forward slashes — the id passed back to the backend. */
  path: string;
  /** Name as it is on disk, extension included. */
  name: string;
  is_dir: boolean;
  /** True for Markdown. With `is_html` this decides what the tab renders
   * itself; the rest open in the OS default app. Everything the folder holds
   * is listed either way. */
  is_markdown: boolean;
  /** True for HTML, rendered statically (scripts off) in a sandboxed frame. */
  is_html: boolean;
  /** True for plain text — JSON, YAML, CSV, logs — shown verbatim, neither
   * parsed nor highlighted (T-0294). The default app stays one click away. */
  is_text: boolean;
  /** Last-modified time, unix seconds; 0 for folders and unreadable files. */
  modified: number;
}

/** One file answering to a `[[wikilink]]` when more than one does. */
export interface WikiLinkMatch {
  /** Absolute path, forward slashes — the id passed back to the backend. */
  path: string;
}

/** How a `[[wikilink]]` resolved (T-0726): exactly one file, several, or none. */
export interface WikiLinkResolution {
  /** The one file answering to the link; null when it is ambiguous or missing. */
  path: string | null;
  /** Every candidate when the name is ambiguous; empty otherwise. */
  matches: WikiLinkMatch[];
}

/** One candidate when the Docs tab resolves a pasted path (T-0362). */
export interface DocsOpenPathMatch {
  /** Absolute path, forward slashes — the id passed back to the backend. */
  path: string;
  is_dir: boolean;
}

/** How a pasted path resolved (T-0362): a direct hit, or tail matches. */
export interface DocsOpenPathResolution {
  /** True when the pasted path itself sits inside a registered root. */
  direct: boolean;
  /** Candidates, longest tail first. */
  matches: DocsOpenPathMatch[];
  /** True when the candidates were found by searching the roots (T-0395):
   * the folders on the way differ from the pasted path's. */
  searched: boolean;
}

/** When a recurring rule fires. All times are the machine's local wall clock. */
export interface RecurringSchedule {
  /** "daily" | "weekly" | "monthly" */
  kind: string;
  /** daily: fire every N days counted from `start_date`. */
  interval_days: number;
  /** weekly: weekdays to fire on, 0 = Sunday .. 6 = Saturday. */
  weekdays: number[];
  /** monthly: day of month, clamped to the last day of shorter months. */
  day_of_month: number;
  /** Time of day, "HH:MM" (24h, local). */
  time: string;
  /** `YYYY-MM-DD`; no occurrence before this date. Empty = no lower bound. */
  start_date: string;
}

/** One recurring-task rule: a task template plus its schedule (T-0110). */
export interface RecurringRule {
  /** Stable id (`R-001`), also the suffix of the `recurring/<id>` tag put on
   * every task the rule generates. Never reused. */
  id: string;
  enabled: boolean;
  title: string;
  /** Body of the generated task; empty = the standard empty sections. */
  body: string;
  status: string;
  assignee: string;
  project: string;
  priority: string;
  model: string;
  /** Extra tags on top of the mandatory `recurring/<id>` marker tag. */
  tags: string[];
  confirm: boolean;
  worktree: boolean;
  /** `due` = occurrence date + this many days; null = no due date. */
  due_offset_days: number | null;
  /** Skip the occurrence while a task from this rule is still open (status !=
   * done, not archived). The slot is still consumed. */
  skip_if_open: boolean;
  schedule: RecurringSchedule;
  /** Unix seconds of the occurrence this rule was last evaluated for
   * (generated or deliberately skipped); null = never fired. */
  last_generated: number | null;
}

/** One schedule note as the picker sees it (`list_schedules`). */
/** One subfolder of a vault project, with how much is in it. */
export interface VaultProjectFolder {
  name: string;
  /** Notes (`*.md`), or files of any type for `attachments/`. */
  count: number;
  /** False when the documented layout does not name this folder. */
  known: boolean;
}

/** One way a project departs from the layout documented in the vault's
 * CLAUDE.md. */
export interface VaultProjectIssue {
  kind:
    | "missing-file"
    | "missing-folder"
    | "loose-task-note"
    | "unknown-folder"
    | "backlog-entry-missing"
    | "duplicate-slug"
    | "invalid-alias"
    | "duplicate-alias";
  severity: "warn" | "info";
  /** The path or name the finding is about, relative to the project folder. */
  target: string;
}

/** One backlog item in a project's `backlog/`, as the task editor's picker
 * sees it. Enough to choose one without reading the notes inside it (T-0253). */
export interface BacklogItem {
  /** `B-NNN`, as a task's `backlog` field records it. */
  id: string;
  title: string;
  /** idea | ready | doing | done | dropped, or empty when the item's entry
   * note is missing or says nothing. */
  status: string;
  /** True when the item is a folder of notes (always true since T-0321). */
  folder: boolean;
}

/** One team knowledge base that lives outside the vault, recorded as a note in
 * the project's `shared/` folder (T-0239). The folder is the registry — these
 * are read off the notes themselves, not out of a list in `_index.md`. */
export interface SharedSpace {
  /** File stem of the note — the id rows are keyed on. */
  name: string;
  /** Absolute path of the note, forward slashes. */
  path: string;
  /** `title` from the note, falling back to the file stem. */
  title: string;
  /** network-drive | google-drive | onedrive | sharepoint | other; empty when
   * the note does not say. */
  kind: string;
  /** The place's canonical address: a UNC path, a local sync path, or a URL. */
  location: string;
  /** How to reach it from this machine. Empty when unset. */
  access: string;
  /** read-only | export-ok. Anything a note does not spell as `export-ok`
   * arrives here as `read-only`: the backend normalises it, because guessing
   * the permissive value would write into someone else's place. */
  direction: string;
  /** `surveyed:` — when the recorded rules were last checked against reality.
   * Empty when unset, which reads the same as long overdue. */
  surveyed: string;
}

/** A vault project (`projects/<slug>/`) as the Projects tab sees it. Distinct
 * from `Project`, which is a *registered repository* in the Repos tab — the
 * two are linked by `repos`, never merged (see `vault_project.rs`). */
export interface VaultProject {
  /** Stripped identity — every other command takes this, never `folder`
   * (T-0278). A folder may carry a `NNNN-` sort prefix; the slug is what is
   * left once that prefix is removed. */
  slug: string;
  /** The folder name exactly as it sits under `projects/` (or
   * `archive/projects/`) — `slug` with its `NNNN-` prefix, if it has one,
   * put back. */
  folder: string;
  /** The `NNNN-` sort prefix, parsed from `folder`. Null for a project
   * folder that predates T-0278 and was never renumbered — it sorts after
   * every numbered one in name order. */
  number: number | null;
  name: string;
  /** `alias` from README.md: the short label session names use in place of the
   * slug. Empty when unset (T-0562). */
  alias: string;
  /** Absolute path, forward slashes. */
  path: string;
  /** `status` from README.md (active | paused | done); empty when unset. */
  status: string;
  /** Paths (or registered names) of the repositories this project belongs to,
   * in file order; the first is the default one. Empty when the project has no
   * repo (T-0216). */
  repos: string[];
  /** `description` from README.md, or the first prose paragraph when unset. */
  summary: string;
  /** Newest mtime under the folder, in unix seconds. */
  updated: number;
  folders: VaultProjectFolder[];
  issues: VaultProjectIssue[];
  /** True when the folder lives under `archive/projects/` instead. */
  archived: boolean;
  /** `pinned:` from `_index.md` — held at the top of the list (T-0231). */
  pinned: boolean;
  /** `order:` from `_index.md` — manual sort position within its group. A
   * float, like a task's order, so one drag rewrites one note. Null when the
   * project has never been dragged, which sorts it last. */
  order: number | null;
  /** The team knowledge bases outside the vault this project is tied to, read
   * from the notes in `shared/`. Empty when none is registered (T-0239). */
  shared: SharedSpace[];
}

export interface ScheduleFile {
  /** Absolute path, forward slashes — the id used by every other command. */
  path: string;
  /** Owning project slug — the folder name with its `NNNN-` sort prefix stripped. */
  project: string;
  title: string;
  /** `YYYY-MM-DD..YYYY-MM-DD` display range from the frontmatter. */
  range: string;
  updated: string;
}

/** A schedule note's full text plus the mtime that guards the next write. */
export interface ScheduleDoc {
  path: string;
  content: string;
  mtime: number;
}

/** One past AI diagram edit, newest first in `DiagramEditRun.history`. */
export interface DiagramEditEntry {
  instruction: string;
  /** "completed" | "failed" */
  state: string;
  message: string;
  seconds: number;
  at: number;
}

/** Live state of the AI diagram-edit runner (`diagram_edit_status` /
 * `diagram-edit:status`), one for every kind of diagram. `state === "running"`
 * also means the open diagram is locked against app-side writes. */
export interface DiagramEditRun {
  /** "idle" | "running" | "completed" | "failed" */
  state: string;
  path: string | null;
  instruction: string | null;
  since: number | null;
  summary: string | null;
  error: string | null;
  stalled: boolean;
  can_undo: boolean;
  history: DiagramEditEntry[];
}

/** One diagram note (Schedule, Mindmap, ...) as the Diagrams tab lists it
 * (`list_diagrams`, T-0680). */
export interface DiagramFile {
  /** Absolute path, forward slashes. */
  path: string;
  /** Owning project slug. */
  project: string;
  title: string;
  /** The note's frontmatter `type`. */
  kind: string;
  updated: string;
  /** `project`, or `backlog:B-NNN` for a note inside a backlog item's folder. */
  scope: string;
}

/** A diagram note's full text plus the mtime that guards the next write
 * (`read_diagram`). */
export interface DiagramDoc {
  path: string;
  content: string;
  mtime: number;
}

/** One mindmap note as the picker sees it (`list_mindmaps`). */
export interface MindmapFile {
  /** Absolute path, forward slashes — the id used by every other command. */
  path: string;
  /** Owning project slug — the folder name with its `NNNN-` sort prefix stripped. */
  project: string;
  title: string;
  updated: string;
}

/** A mindmap note's full text plus the mtime that guards the next write. */
export interface MindmapDoc {
  path: string;
  content: string;
  mtime: number;
}

/** Config for the built-in vault-tidy routine (T-0050). */
export interface TidySettings {
  /** Master on/off for the *scheduled* routine (manual runs ignore this). */
  enabled: boolean;
  /** Which agent CLI to launch: "claude-code" | "opencode". */
  assignee: string;
  /** Model passed to the agent via --model; empty = the agent's default. */
  model: string;
  /** Anchor (unix seconds) the interval schedule is phased from. */
  anchor: number | null;
  /** Hours between scheduled runs, measured from the anchor. */
  interval_hours: number;
  /** Inbox files are only considered once at least this many days old. */
  stale_days: number;
  /** Inbox subfolders skipped entirely (work-in-progress hold areas). */
  exclude_dirs: string[];
  /** Unix seconds of the last run (scheduled or manual). */
  last_run: number | null;
  /** Session id of the last run, kept so resume survives an app restart. */
  last_session_id: string | null;
}

/** Live state of the vault-tidy runner, from `tidy_status` / `tidy:status`. */
export interface TidyRun {
  /** "idle" | "running" | "completed" | "failed" */
  state: string;
  since: number | null;
  at: number | null;
  summary: string | null;
  error: string | null;
  session_id: string | null;
  stalled: boolean;
}

/** The tidy agent's parked filing proposal for an inbox note (T-0104). */
export interface InboxPending {
  /** Why the agent did not file the note itself. */
  reason: string;
  /** Where it thinks the note belongs — free text, often several candidates. */
  proposal: string;
}

/** One unfiled note in the vault's `inbox/` folder. */
export interface InboxNote {
  /** Absolute path, forward slashes — the id used by `readInboxNote`. */
  path: string;
  /** Vault-relative path, forward slashes. */
  rel_path: string;
  /** File name without the `.md` extension. */
  name: string;
  /** Last-modified time, unix seconds. */
  modified: number;
  /** Whole days since `modified`. */
  age_days: number;
  /** Old enough for the tidy routine to act on (tidy `stale_days`). */
  stale: boolean;
  pending: InboxPending | null;
}

/** Per-model download/active status for Settings > Voice. */
export interface SttModelStatus {
  model: string;
  size_label: string;
  downloaded: boolean;
  active: boolean;
}

/** One recorded voice-input transcript (safety net for lost-focus pastes). */
export interface VoiceHistoryEntry {
  id: string;
  text: string;
  /** ISO 8601 UTC timestamp. */
  created: string;
  model: string;
}

/** One voice meeting session: dictation transcripts accumulated into a file. */
export interface VoiceMeeting {
  /** Start-time millis; also the Markdown file's basename. */
  id: string;
  /** ISO 8601 UTC timestamp of when the meeting started. */
  started: string;
  /** Number of transcript sections appended so far. */
  entries: number;
  /** Absolute path of the meeting's Markdown file. */
  path: string;
}

/** Periodic meeting-structuring run state (T-0318). Null when no meeting. */
export interface MeetingStructStatus {
  /** A structuring run is in flight. */
  running: boolean;
  /** Seconds between runs; 0 means the periodic run is off. */
  intervalSecs: number;
  /** Transcript entries already covered by the last successful run. */
  structuredEntries: number;
  /** Unix seconds of the last successful run, if any. */
  lastOkAt: number | null;
  /** The last run's failure, if it failed (retried next tick). */
  lastError: string | null;
}

/** Live voice capture state for the Meeting panel (T-0333). */
export interface VoiceCaptureStatus {
  /** A recording session is in flight. */
  recording: boolean;
  /** A session ended and its tail is being transcribed. */
  transcribing: boolean;
  /** A user stop is holding meeting auto-capture down. */
  holdAuto: boolean;
  /** A meeting session is active. */
  meetingActive: boolean;
}

/** One paste-ready snippet in the clips picker. Array order is the display
 * order — the editor sends the whole list back after any edit or reorder. */
/** A saved ink capture (annotated screenshot), as the Ink tab lists it. */
export interface InkCapture {
  path: string;
  name: string;
  width: number;
  height: number;
  /** File mtime in ms since the epoch; the list is sorted on it. */
  modified_ms: number;
  size_bytes: number;
  /** `data:image/png;base64,...` of a downscaled preview. */
  thumbnail: string;
}

export interface Clip {
  id: string;
  label: string;
  text: string;
}

export interface WindowRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The main window's saved geometry: position in physical pixels, size in
 * logical pixels. */
export interface MainWindowRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Worktree {
  path: string;
  repo_path: string;
  repo_name: string;
  branch: string;
  head: string;
  /** True for the repo's primary working tree (not a task worktree). */
  is_main: boolean;
  bare: boolean;
  locked: boolean;
  detached: boolean;
  /** Has uncommitted or untracked changes. */
  dirty: boolean;
  /** Task id parsed from a `task/<id>` branch, if any. */
  task_id: string | null;
}

export type SortMode = "Name" | "Recent";

export interface Config {
  version: number;
  projects: Project[];
  presets: Preset[];
  selected: string[];
  settings: Settings;
  sort: SortMode;
}

export interface GitInfo {
  is_repo: boolean;
  branch: string;
  detached: boolean;
  has_upstream: boolean;
  ahead: number;
  behind: number;
  changes: number;
  branches: string[];
  error: string | null;
}

export interface UpdateInfo {
  tag: string;
  url: string;
}

/** One line of the app's own diagnostic log, from `diagnostic_log`. A release
 * build has no console, so this is how the recorded lines reach the user. */
export interface DiagEntry {
  /** Local `HH:MM:SS.mmm`. The log file carries the date as well. */
  time: string;
  message: string;
}

/** Where the diagnostic log file is and how big it has grown, from
 * `diagnostic_log_info`. */
export interface DiagLogInfo {
  path: string;
  dir: string;
  bytes: number;
  /** Lines currently held in memory, i.e. the most `diagnostic_log` can return. */
  buffered: number;
}

/** Health of the shared global keyboard listener behind the ink (double-press
 * Alt) and clips (double-tap Ctrl) gestures, from `input_listener_diagnostics`.
 * Durations are milliseconds; `null` means it has never happened. */
export interface InputListenerDiagnostics {
  running: boolean;
  consumers: string[];
  uptime_ms: number | null;
  /** Time since the last key transition the listener saw. A large value while
   * the user is actively typing means the registration went dead. */
  last_input_ms_ago: number | null;
  input_count: number;
  reregistrations: number;
  restarts: number;
  /** Times the external watchdog rebuilt a dead listener thread or a
   * registration that no longer pointed at the listener. */
  rebuilds: number;
  last_rebuild_reason: string | null;
  last_reregister_ms_ago: number | null;
  last_reregister_reason: string | null;
  last_error: string | null;
  /** An elevated app is in the foreground, so Windows withholds every key
   * from workhub (UIPI) — not something the listener can fix. */
  elevated_foreground: boolean;
}

/** Per-file comparison state between the shipped vault template and the
 * configured vault, from `check_vault_template` (T-0061). */
export type TemplateFileState = "added" | "updatable" | "conflict" | "up_to_date";

export interface TemplateDiffFile {
  path: string;
  state: TemplateFileState;
}

/** One file the template stopped shipping whose vault copy is still there and
 * still identical to what it shipped, so removing it loses nothing (T-0274).
 * Kept separate from `files` because removing is the opposite operation from
 * applying content, and is never done automatically. */
export interface TemplateRemoval {
  path: string;
}

export interface TemplateDiff {
  files: TemplateDiffFile[];
  removed: TemplateRemoval[];
}

/** A local branch checked out in a linked worktree; the main tree cannot
 *  switch to it until that worktree lets go. */
export interface BranchWorktree {
  branch: string;
  path: string;
  task_id: string | null;
}

export interface BranchList {
  local: string[];
  remote: string[];
  current: string;
  worktrees: BranchWorktree[];
}

export interface CommitRef {
  name: string;
  kind: "branch" | "remote" | "tag" | "head";
  is_head: boolean;
}

export interface CommitEntry {
  hash: string;
  parents: string[];
  author: string;
  date: number;
  refs: CommitRef[];
  subject: string;
}

export interface CommitFileChange {
  path: string;
  /** Original path for renames/copies. */
  old_path: string | null;
  /** Single-letter status: "A" | "M" | "D" | "R" | "C" | "T" | "U" (untracked). */
  status: string;
  /** Added/removed line counts; null for binary files. */
  additions: number | null;
  deletions: number | null;
}

export interface GitLog {
  commits: CommitEntry[];
  head: string;
  current_branch: string;
  uncommitted: number;
  has_more: boolean;
}

export type TaskStatus = "inbox" | "todo" | "doing" | "review" | "done";
export type TaskAssignee = "me" | "claude-code" | "opencode";
export type TaskPriority = "low" | "medium" | "high";

export interface Task {
  id: string;
  title: string;
  status: TaskStatus;
  assignee: TaskAssignee;
  project: string;
  /** `B-NNN` of the backlog item in `projects/<project>/backlog/` this task
   * belongs to; empty when the task stands alone. The link runs this way only
   * — the item never lists its tasks (T-0253). */
  backlog: string;
  priority: TaskPriority;
  /** AI model passed as `--model` on task launches; empty = agent default. */
  model: string;
  /** Manual sort position within a status column; null when never reordered. */
  order: number | null;
  due: string;
  /** Planned start time (`YYYY-MM-DD HH:MM`, local time); empty when unset. */
  scheduled: string;
  /** Optional estimated duration in minutes (positive integer); null when unset. */
  duration: number | null;
  tags: string[];
  /** Hidden from the board by default; toggled via the task context menu. */
  archived: boolean;
  /** Confirm/plan-first mode: a launched agent drafts a plan and waits for
   * approval before executing, instead of running autonomously. */
  confirm: boolean;
  /** git worktree mode: a launched agent works in a dedicated worktree so
   * parallel tasks on the same repo don't collide. */
  worktree: boolean;
  /** Waiting on something external: the task keeps its status but cannot move
   * until someone else acts. Orthogonal to status — any column can be blocked. */
  blocked: boolean;
  /** One-line summary of what the task is waiting on; empty when not blocked. */
  blocked_note: string;
  /** `YYYY-MM-DD` the task became blocked, for the stalled-days badge. */
  blocked_since: string;
  /** Ids of tasks that must be `review` or `done` before this one can start. Not a flag
   * anyone sets by hand: whether the task is waiting is derived from the
   * predecessors' status (see `lib/task-dependencies.ts`). */
  depends_on: string[];
  created: string;
  updated: string;
  /** `YYYY-MM-DD HH:MM` (local time) the task's status last changed to `done`.
   * Empty when the task is not done, or was finished before the stamp existed.
   * Written by the backend on the transition itself, never edited by hand. */
  completed: string;
  file: string;
  body: string;
}

/**
 * A breaking-change notice (T-0377). Bundled with the app; see
 * `src-tauri/src/notices.rs` for why one fires on the vault's shape rather
 * than on the version it was introduced in.
 */
export interface Notice {
  id: string;
  /** The release that introduced the change. Shown, never used to gate. */
  since: string;
  /** `breaking` keeps coming back until marked read; anything else dismisses. */
  severity: "breaking" | "info";
  title: string;
  /** One line, for the banner. */
  summary: string;
  /** Markdown, for the detail dialog. */
  body: string;
  /** Plugin name -> minimum version needed before the action can be carried out. */
  requires: { plugin: Record<string, string> };
  action: NoticeAction;
}

export interface NoticeAction {
  title: string;
  /** Markdown, written into the filed task's `## Description`. */
  body: string;
  /** Vault project slug the task is filed under; empty for none. */
  project: string;
}

export interface CreateTaskInput {
  title: string;
  status?: TaskStatus;
  assignee?: TaskAssignee;
  project?: string;
  backlog?: string;
  priority?: TaskPriority;
  model?: string;
  confirm?: boolean;
  worktree?: boolean;
  blocked?: boolean;
  blockedNote?: string;
  blockedSince?: string;
  dependsOn?: string[];
  due?: string;
  scheduled?: string;
  duration?: number;
  tags?: string[];
  body?: string;
}

export interface UpdateTaskInput {
  id: string;
  title?: string;
  backlog?: string;
  status?: TaskStatus;
  assignee?: TaskAssignee;
  project?: string;
  priority?: TaskPriority;
  model?: string;
  order?: number;
  due?: string;
  scheduled?: string;
  /** Positive minutes sets duration; `0` clears it. */
  duration?: number;
  tags?: string[];
  archived?: boolean;
  confirm?: boolean;
  worktree?: boolean;
  /** Toggling this wins over the two detail fields: unblocking clears them,
   * blocking without a date stamps today (see `update_task` in tasks.rs). */
  blocked?: boolean;
  blockedNote?: string;
  blockedSince?: string;
  /** Replaces the whole list; empty clears it. A loop is refused by the backend. */
  dependsOn?: string[];
  body?: string;
}

export type GraphOp =
  | { kind: "checkout"; branch: string }
  | { kind: "checkout_commit"; hash: string }
  | { kind: "discard_changes"; include_untracked: boolean }
  | { kind: "create_branch"; name: string; hash: string; checkout: boolean }
  | { kind: "delete_branch"; name: string; force: boolean }
  | { kind: "merge"; branch: string }
  | { kind: "rebase"; branch: string }
  | { kind: "push" }
  | { kind: "pull" }
  | { kind: "fetch" }
  | { kind: "reset"; hash: string; mode: "soft" | "mixed" | "hard" }
  | { kind: "cherry_pick"; hash: string }
  | { kind: "create_tag"; name: string; hash: string }
  | { kind: "delete_tag"; name: string };

// ---- persona plugin (Persona tab) ----

export interface PersonaLevel {
  /** `light` | `normal` | `heavy` */
  id: string;
  /** Display label from the character file (`level_normal: 明快`). */
  label: string;
  /** Prose of the matching `## レベル: <label>` section; empty when absent. */
  body: string;
}

export interface PersonaSection {
  heading: string;
  body: string;
}

export interface PersonaCharacter {
  id: string;
  name: string;
  source: string;
  statusline: string;
  /** `user` for a hand-made character, `bundled` for one shipped by the plugin. */
  origin: "user" | "bundled";
  file: string;
  /** Display position from the character file; the backend sorts on it. */
  order: number;
  levels: PersonaLevel[];
  sections: PersonaSection[];
}

export interface PersonaState {
  enabled: boolean;
  character: string | null;
  level: string;
  /** True while `PERSONA_DEFAULT` is set, which makes any write ineffective. */
  env_override: boolean;
  config_path: string;
}

// ---- workhub marketplace plugins (Plugins tab) ----

/** Where a plugin is installed: `either` means both scopes are legitimate. */
export type PluginScope = "project" | "user" | "either";

/**
 * How much the harness needs a plugin, decided by what breaks without it:
 * `required` — an app feature or an agent launch stops working;
 * `recommended` — nothing breaks, but the harness is noticeably worse;
 * `optional` — a matter of taste or tech stack.
 */
export type PluginTier = "required" | "recommended" | "optional";

export interface PluginInstall {
  /** `user` | `project` | `local` | `managed` */
  scope: string;
  version: string;
  /** Project this install belongs to; empty for a user-scope install. */
  project_path: string;
  /** Where Claude Code unpacked this install — the plugin's actual contents. */
  install_path: string;
}

/** One skill, agent or command a plugin ships — all three are Markdown + frontmatter. */
export interface PluginEntry {
  /** `name` from the frontmatter, or the file/folder name when it says nothing. */
  name: string;
  description: string;
  /** An agent's `model`; empty for skills and commands. */
  model: string;
  path: string;
}

/** The hooks one event has registered, in the order `hooks.json` lists them. */
export interface PluginHookEvent {
  event: string;
  /** Each command as written — `${CLAUDE_PLUGIN_ROOT}` and all. */
  commands: string[];
}

/** What a plugin is made of, read from the version that is actually installed. */
export interface PluginDetails {
  name: string;
  version: string;
  description: string;
  author: string;
  /** Root the contents were read from; empty when nothing is installed. */
  install_path: string;
  /** False when there is no install to read — enabled but not fetched yet. */
  installed: boolean;
  skills: PluginEntry[];
  agents: PluginEntry[];
  commands: PluginEntry[];
  hooks: PluginHookEvent[];
}

/** One registered marketplace, and what the app could read of it. */
export interface MarketplaceInfo {
  name: string;
  clone_path: string;
  clone_found: boolean;
  /** True only for a marketplace shipping catalog.json — workhub's own.
   * Without it nothing can be called required, missing or recommended. */
  catalog_found: boolean;
  /** ISO-8601 timestamp of the last refresh; empty when unknown. */
  marketplace_updated: string;
}

export interface PluginRow {
  name: string;
  /** Marketplace this row belongs to — the second half of `<name>@<market>`. */
  marketplace: string;
  /** False for a plugin installed or enabled but absent from catalog.json. */
  in_catalog: boolean;
  /** Empty for an uncatalogued row. */
  tier: PluginTier | "";
  /** Empty when the catalog does not say (an uncatalogued row). */
  scope: PluginScope | "";
  summary: string;
  /** From the marketplace clone's plugin.json; empty when unknown. */
  latest_version: string;
  installs: PluginInstall[];
  enabled_project: boolean;
  enabled_user: boolean;
}

export interface AntigravityModsState {
  gemini_dir_found: boolean;
  installed: boolean;
  installed_version: string;
  has_deps: boolean;
  latest_version: string;
  source_found: boolean;
  deploy_path: string;
}

export interface PluginsState {
  /** The marketplace the tab is about — the one with the catalog. */
  marketplace: string;
  /** Every registered marketplace, `marketplace` first and the rest by name. */
  marketplaces: MarketplaceInfo[];
  /** Vault `.claude/settings.json`; empty when no vault is configured. */
  project_settings_path: string;
  user_settings_path: string;
  rows: PluginRow[];
  antigravity_mods?: AntigravityModsState;
}

/** One `claude plugin …` run, shown verbatim so nothing is paraphrased away. */
export interface PluginCommandResult {
  command: string;
  ok: boolean;
  output: string;
}
