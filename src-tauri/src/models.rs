use serde::{Deserialize, Serialize};

/// A registered project (one local repository / folder).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Project {
    /// Absolute path; also serves as the stable id.
    pub path: String,
    pub name: String,
    #[serde(default)]
    pub tags: String, // comma-separated
    #[serde(default)]
    pub favorite: bool,
    #[serde(default)]
    pub notes: String,
    /// Unix seconds of the last time this project was opened from Workhub.
    #[serde(default)]
    pub last_opened: Option<u64>,
    /// Extra branches (beyond the dynamically-computed defaults: HEAD, the
    /// default branch, and their upstreams) always shown in this repo's git
    /// graph. Machine-local, alongside `favorite` — a repo path is specific
    /// to one machine (T-0408).
    #[serde(default)]
    pub graph_branches: Vec<String>,
    /// Show every ref in the git graph (`git log --all`) instead of the
    /// default/extra ref set. Machine-local, same reasoning as `favorite`.
    #[serde(default)]
    pub graph_show_all: bool,
}

/// A named set of projects that can be selected in one click.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Preset {
    pub name: String,
    pub paths: Vec<String>,
}

/// External command templates. `{path}` is replaced with the project path.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Settings {
    #[serde(default = "default_vscode_cmd")]
    pub vscode_cmd: String,
    #[serde(default = "default_terminal_cmd")]
    pub terminal_cmd: String,
    #[serde(default = "default_agent_cmd")]
    pub agent_cmd: String,
    #[serde(default = "default_opencode_cmd")]
    pub opencode_cmd: String,
    /// Launch AI agents in a fresh herdr workspace instead of a plain terminal.
    #[serde(default = "default_true")]
    pub use_herdr: bool,
    /// Path or command name for the herdr CLI.
    #[serde(default = "default_herdr_cmd")]
    pub herdr_cmd: String,
    /// Start workhub when the user signs in to Windows (T-0258). The app is
    /// a resident one — global hotkeys, the vault watcher and the tidy
    /// scheduler only exist while it runs — so forgetting to launch it is
    /// indistinguishable from the features being off.
    ///
    /// Machine-local on purpose: it is backed by a registry entry holding
    /// *this* install's exe path, which no other machine can use. See
    /// `.claude/rules/settings-placement.md`.
    #[serde(default)]
    pub autostart: bool,
    /// Check GitHub Releases for a newer version on startup.
    #[serde(default = "default_true")]
    pub check_updates: bool,
    /// Check the vault template for updates against the current vault on
    /// startup (T-0061). Mirrors `src/types.ts`'s `Settings.check_template_updates`
    /// — see the `settings_field_parity` test below, which fails the build if
    /// the two drift apart again.
    #[serde(default = "default_true")]
    pub check_template_updates: bool,
    /// Apply the vault template updates that cannot destroy user content
    /// (missing files, and files still identical to the last-applied
    /// baseline) without asking (T-0196). Conflicting files always keep
    /// asking. Mirrors `src/types.ts`'s `Settings.auto_apply_template_updates`.
    #[serde(default = "default_true")]
    pub auto_apply_template_updates: bool,
    /// Notify on startup when the long-term memory engine has not been set
    /// up on this machine yet (T-0060). The notice only points the user at
    /// the `memory-setup` agent skill; the app never installs anything.
    #[serde(default = "default_true")]
    pub check_memory_setup: bool,
    /// Long-term memory hooks in Claude Code sessions (capture + inject).
    /// Read by the plugin hooks from this config file; the app itself only
    /// stores the flag.
    #[serde(default = "default_true")]
    pub memory_claude_code: bool,
    /// Long-term memory adapter in OpenCode sessions (capture + inject).
    /// Read by the vault's OpenCode memory plugin from this config file.
    #[serde(default = "default_true")]
    pub memory_opencode: bool,
    /// Secretary agent (T-0154): agents consult a `secretary` subagent before
    /// interrupting the owner, and file what it escalates into
    /// `_ai/comms/`. Consulting costs tokens, so it is **off by default**
    /// (T-0158) and turned on deliberately. Read by the plugin hooks from this
    /// config file; the app only stores the flag.
    #[serde(default)]
    pub secretary_enabled: bool,
    /// Screen-annotation overlay (double-press-and-hold Alt to draw),
    /// including its low-level keyboard hook.
    #[serde(default = "default_true")]
    pub ink_enabled: bool,
    /// Where Alt+C writes annotated screen captures. Empty means the vault's
    /// `attachments/ink/`, which is where they belong when there is a vault;
    /// the setting exists for the people who want them somewhere shared.
    #[serde(default)]
    pub ink_dir: String,
    /// Absolute path to the workhub Obsidian vault (task data store). Unset
    /// until the user configures or initializes a vault.
    #[serde(default)]
    pub vault_path: Option<String>,
    /// Root directory under which task worktrees are created, laid out as
    /// `<worktree_root>/<task-id>/<repo-name>`. Named in the launch prompt of
    /// a task with `worktree: true`, so the agent creates them where the user
    /// asked (T-0305). The worktree panel does not read it — `git worktree
    /// list` reports the real paths, so the panel finds them wherever they
    /// are. Machine-local: a worktree root is a path on one PC.
    #[serde(default = "default_worktree_root")]
    pub worktree_root: String,
    /// Show the herdr client inside an embedded terminal panel (xterm.js +
    /// ConPTY) in the Tasks view instead of relying on an external Windows
    /// Terminal window. Only meaningful together with `use_herdr`.
    #[serde(default)]
    pub terminal_embed: bool,
    /// Quick capture: global hotkey opens a small always-on-top window that
    /// creates an inbox task from the clipboard.
    #[serde(default = "default_true")]
    pub quick_capture_enabled: bool,
    /// Preferred quick-capture hotkey; fallbacks are tried if taken.
    #[serde(default = "default_quick_capture_shortcut")]
    pub quick_capture_shortcut: String,
    /// Last position/size of the quick-capture window (logical pixels),
    /// carried over to the next open. Unset until first moved/closed.
    #[serde(default)]
    pub quick_capture_rect: Option<WindowRect>,
    /// Last size of the ink preview window (logical pixels), carried over to
    /// the next open. Unset until first moved/closed.
    #[serde(default)]
    pub ink_preview_rect: Option<WindowRect>,
    /// Last size of the task editor window (logical pixels), carried over to
    /// the next open; the position is deliberately not kept (see
    /// task_editor.rs). Unset until first closed.
    #[serde(default)]
    pub task_editor_rect: Option<WindowRect>,
    /// Whether the task editor window was maximized when it was last closed.
    /// Kept apart from `task_editor_rect`, which stays at the last *restored*
    /// geometry so un-maximizing lands back where the window used to be.
    #[serde(default)]
    pub task_editor_maximized: bool,
    /// Where the main window was left (T-1275): position in physical pixels,
    /// size in logical pixels. When it was maximized this stays at the last
    /// restored geometry (see `main_window_maximized`). Machine-local, so not
    /// in `vault_settings::VAULT_SCOPED`. Written by the backend only (see
    /// main_window_state.rs). Unset until first closed.
    #[serde(default)]
    pub main_window_rect: Option<MainWindowRect>,
    /// Whether the main window was maximized when last seen.
    #[serde(default)]
    pub main_window_maximized: bool,
    /// Voice input: global hotkey toggles local speech-to-text dictation,
    /// pasted into whatever app has focus.
    #[serde(default = "default_true")]
    pub voice_enabled: bool,
    /// Preferred voice-input hotkey; a fallback is tried if taken.
    #[serde(default = "default_voice_hotkey")]
    pub voice_hotkey: String,
    /// Whisper ggml model used for transcription: "tiny" | "base" | "small".
    #[serde(default = "default_voice_model")]
    pub voice_model: String,
    /// Transcription language: "auto" or an ISO code (e.g. "en", "ja").
    #[serde(default = "default_voice_language")]
    pub voice_language: String,
    /// Where the voice indicator appears when a recording starts:
    /// "caret" (next to the focused app's text caret, falling back to the
    /// mouse cursor) or "fixed" (the position it was last dragged to, or
    /// bottom-center of the primary monitor).
    #[serde(default = "default_voice_indicator_placement")]
    pub voice_indicator_placement: String,
    /// Last dragged position of the voice indicator window (physical
    /// pixels, top-left), carried over to the next show. Only consulted in
    /// "fixed" placement. Unset until the user first drags it.
    #[serde(default)]
    pub voice_indicator_position: Option<(i32, i32)>,
    /// Voice meeting: also capture the system's output audio (the other
    /// side's voice) via WASAPI loopback and mix it with the microphone.
    /// Machine-local: it names an audio device capability of this PC, not a
    /// property of the vault.
    #[serde(default)]
    pub voice_system_audio: bool,
    /// Clips: a clibor-style snippet picker opened by a double-tapped
    /// modifier, pasting the picked snippet into the app that had focus.
    #[serde(default = "default_true")]
    pub clips_enabled: bool,
    /// Which gesture opens the picker: "ctrl-double" | "shift-double" |
    /// "off". Alt is deliberately not offered — the ink overlay owns it.
    #[serde(default = "default_clips_gesture")]
    pub clips_gesture: String,
    /// Last position/size of the clips popup (logical pixels), carried over
    /// to the next open. Unset until first moved/closed.
    #[serde(default)]
    pub clips_rect: Option<WindowRect>,
    /// Language AI agents reply to the owner in, and write a task file's
    /// `## Plan` and `## Results` sections in: "en" | "ja". Injected into
    /// every agent turn (see the `response_language_inject` toggle below) —
    /// never affects code, comments, commit messages, or other repository
    /// artifacts. Renamed from `task_language` (T-0388); the old key is still
    /// read via `serde(alias)` so existing on-disk configs keep working.
    #[serde(alias = "task_language", default = "default_task_language")]
    pub language: String,
    /// Whether the language above is reminded to the agent on every turn, in
    /// both Claude Code and OpenCode (T-0388). On by default — the whole
    /// point of the setting is that static instructions alone were not
    /// enough to stop mid-session drift into English. Vault-scoped like
    /// `language` itself: whether the reminder fires is the team's call.
    #[serde(default = "default_true")]
    pub response_language_inject: bool,
    /// Whether the `worktree-guard` hook asks the owner before an agent creates
    /// a git worktree for a task that does not set `worktree: true`. Off by
    /// default: the ask stalls unattended runs such as a task chain, so it is
    /// switched on only when wanted. Vault-scoped; the hook reads it from
    /// `<vault>/.workhub/settings.json`.
    #[serde(default)]
    pub worktree_guard: bool,
    /// Free-form instructions appended to every agent prompt, both when
    /// launching an agent and when copying the prompt (T-0078). Empty by
    /// default. Whitespace is normalized before it is embedded — see
    /// `actions::build_agent_prompt`.
    #[serde(default)]
    pub custom_prompt: String,
    /// Whether "copy prompt" puts each instruction of the agent prompt on its
    /// own line (T-0285). On by default, because the copied prompt is read by
    /// a human before it is pasted. Only the clipboard copy is affected: a
    /// launch command line and the Claude Desktop URL stay single-line
    /// whatever this says, since a newline there truncates the command.
    #[serde(default = "default_true")]
    pub prompt_copy_multiline: bool,
    /// What "send to Claude Desktop" opens (T-0095): "code" opens a Claude
    /// Code session rooted at the vault, carrying the same prompt a terminal
    /// launch would; "chat" opens a plain chat with the task's Description,
    /// which has no skills and cannot work the task.
    #[serde(default = "default_claude_desktop_mode")]
    pub claude_desktop_mode: String,
    /// Built-in vault-tidy routine (T-0050): periodically files stale inbox
    /// notes and refreshes the tasks/archive index via a headless agent.
    #[serde(default)]
    pub tidy: TidySettings,
    /// Agent CLI used for AI diagram edits (every kind: schedule, mindmap,
    /// matrix2x2, flow, pfd, algorithm, usecase, architecture, ifdam): "claude-code" |
    /// "opencode". Unified in T-0685
    /// from the former `schedule_*` / `mindmap_*` triples, which are not read.
    #[serde(default = "default_schedule_assignee")]
    pub diagram_assignee: String,
    /// Model passed to that agent via `--model`; empty = the agent's default.
    #[serde(default)]
    pub diagram_model: String,
    /// Default an AI diagram edit to the confirm-first mode (show the diff,
    /// apply on approval) instead of applying immediately.
    #[serde(default)]
    pub diagram_confirm: bool,
    /// How often a running meeting's transcript is sent to a headless agent
    /// for structuring (T-0318), in seconds. 0 disables the periodic run
    /// (the manual minutes prompt still works).
    ///
    /// Vault-scoped like the diagram agent preferences: how often
    /// this vault's meetings get structured is the team's call, not a
    /// property of this machine.
    #[serde(default = "default_meeting_struct_interval_secs")]
    pub meeting_struct_interval_secs: u64,
    /// Agent CLI used for meeting structuring: "claude-code" | "opencode".
    /// Vault-scoped, same reasoning as `diagram_assignee`.
    #[serde(default = "default_schedule_assignee")]
    pub meeting_struct_assignee: String,
    /// Model passed to that agent via `--model`; empty = the agent's default.
    #[serde(default)]
    pub meeting_struct_model: String,
    /// Vault-relative folder holding meeting files (transcript, minutes, run
    /// logs) (T-0338). Vault-scoped like `docs_roots`: a location inside the
    /// vault the team agreed on, portable across machines — never an absolute
    /// path. Empty or unsafe (absolute, escaping) values fall back to the
    /// legacy `~/.workhub/meetings`.
    #[serde(default = "default_voice_meetings_dir")]
    pub voice_meetings_dir: String,
    /// Default destination for HTML exports. Empty = the project's own
    /// `attachments/` folder, which is what keeps an export attached to the
    /// project it describes.
    #[serde(default)]
    pub schedule_export_dir: String,
    /// Recurring task rules (T-0110): definitions the app turns into real tasks
    /// on their own schedule. Evaluated by the frontend, which owns local-time
    /// calendar arithmetic; the backend only persists them.
    #[serde(default)]
    pub recurring: Vec<RecurringRule>,
    /// Registered document roots for the Docs tab (T-0259): folders whose
    /// Markdown is browsed read-only, typically a Google Drive share the team
    /// keeps its notes in.
    ///
    /// **Vault-scoped** (see `vault_settings::VAULT_SCOPED`), which is the one
    /// deliberate exception to "paths are machine-local": a shared drive's
    /// location is a value the *team* agreed on, not a property of this PC —
    /// the vault's own `shared/` notes already record such locations in
    /// `location:`.
    ///
    /// A machine that mounts the same share on a different letter therefore
    /// has to edit the path, which changes it for every machine. That is the
    /// accepted trade: a per-machine override existed here briefly and bought
    /// nothing on a single-PC setup while costing a whole concept in the UI.
    /// Reintroduce it only when a second machine actually disagrees — the
    /// stored shape does not have to change for that.
    #[serde(default)]
    pub docs_roots: Vec<DocsRoot>,
    /// Breaking-change notices the owner has marked as dealt with (T-0377).
    ///
    /// Vault-scoped, and the reason is the thing being tracked: not "has this
    /// person read it" but "has **this vault** been dealt with". A second PC
    /// that clones an already-migrated vault must not be warned about a move
    /// that happened months ago on the first one.
    #[serde(default)]
    pub notices_read: Vec<String>,
    /// PlantUML server the Docs tab renders ```plantuml fences with
    /// (T-0279), e.g. `https://www.plantuml.com/plantuml`. Empty — the
    /// default — leaves the fences as code: rendering sends the diagram's
    /// source to that server, and a team's documents are not something to
    /// hand to a third party without being asked. Vault-scoped with
    /// `docs_roots`, since which server the team's diagrams go to is the
    /// team's call, not a property of this machine.
    #[serde(default)]
    pub docs_plantuml_server: String,
    /// Folders and files starred in the Docs tab's Shortcuts section (T-0276),
    /// in the order they are shown - the list *is* the order, so reordering is
    /// a whole-list save like adding and removing are.
    ///
    /// Vault-scoped with `docs_roots`: every entry is a path inside one of
    /// those roots, so a list that stayed behind would be useless on the
    /// second PC that does get the roots back.
    #[serde(default)]
    pub docs_shortcuts: Vec<DocsShortcut>,
    /// Whether the Docs tab splits its sidebar into a folder tree and a file
    /// list (T-0276), the way Obsidian's Notebook Navigator does. Off - the
    /// default - the sidebar is one tree holding folders and files together,
    /// which is what the tab shipped with.
    ///
    /// Vault-scoped: it says how these documents are read, not what this
    /// machine is, the same reasoning as `ui_locale`.
    #[serde(default)]
    pub docs_list_pane: bool,
    /// Whether the Docs tab loads images from `https:` URLs (T-0329). Off —
    /// the default — an external image reads as unreadable, like any other
    /// source the backend is not asked about: fetching one announces the read
    /// to whoever serves it, which is the reader's call, not the tab's.
    ///
    /// Vault-scoped: it says how these documents are read, the same
    /// reasoning as `docs_list_pane`.
    #[serde(default)]
    pub docs_allow_remote_images: bool,
    /// Whether the Docs tab lists dot-entries - `.backup`, `.obsidian`,
    /// `.git` (T-0394). Off - the default - they are hidden, which is what the
    /// tab shipped with: most of them are tools' bookkeeping. `desktop.ini`
    /// stays hidden either way.
    ///
    /// Vault-scoped: it says how these documents are read, the same
    /// reasoning as `docs_list_pane`.
    #[serde(default)]
    pub docs_show_hidden: bool,
    /// Daily working hours (`HH:MM-HH:MM`, default `"09:00-18:00"`), used by
    /// the timeline view to compute full-day free slots (T-1849).
    ///
    /// Vault-scoped: working hours belong to the owner's routine rather than
    /// one machine, so a second PC cloning the vault gets the same range.
    #[serde(default = "default_work_hours")]
    pub work_hours: String,
    /// Display language of the app UI: "en" | "ja" (T-0409). Display only -
    /// nothing written to a file is ever localized. The schedule calendar and
    /// its HTML export follow it too; it replaces the schedule-only
    /// `schedule_locale`, whose old key is still read via `serde(alias)` so
    /// existing on-disk configs keep their choice.
    ///
    /// Vault-scoped: which language the owner reads the app in travels with
    /// the vault, like the agents' reply `language`.
    #[serde(alias = "schedule_locale", default = "default_ui_locale")]
    pub ui_locale: String,
    /// Order of the top-bar tabs, as the owner arranged it (T-0684): tab keys,
    /// hidden ones included. Empty means "the built-in order"; a key that is
    /// unknown (a tab from a newer or older build) is ignored and a tab missing
    /// from the list is appended, so the list never has to be migrated.
    ///
    /// Vault-scoped, not machine-local: the arrangement is a preference about
    /// how the owner works, and a second PC should show the same bar. Split it
    /// per machine only if the two ever need to differ (decision-policy P-31).
    #[serde(default)]
    pub tab_order: Vec<String>,
    /// Top-bar tabs the owner hid (T-0684). A hidden tab is also absent from
    /// the `»` overflow menu, but stays reachable from the Ctrl+K quick switch
    /// and can be restored from the tab bar's context menu. Vault-scoped, like
    /// `tab_order`.
    #[serde(default)]
    pub hidden_tabs: Vec<String>,
    /// Side panels of the Diagrams tab the owner hid (T-0686), as
    /// `<kind>:<left|right>` entries (`flow:right`). A panel is open unless it
    /// is listed. Vault-scoped, like `tab_order`: how the owner lays out their
    /// work, the same on a second PC.
    #[serde(default)]
    pub diagram_hidden_panels: Vec<String>,
    /// Kinds whose group header is collapsed in the Diagrams tab list
    /// (T-0701), by kind key (`flow`). Vault-scoped, like the panels above.
    #[serde(default)]
    pub diagram_collapsed_kinds: Vec<String>,
    /// How the Diagrams tab list orders notes within a group (T-0701):
    /// `updated` (newest first) or `name`. Vault-scoped.
    #[serde(default = "default_diagram_list_sort")]
    pub diagram_list_sort: String,
}

/// Config for the built-in vault-tidy routine. The scheduler decides *whether*
/// there is work with a cheap mechanical scan (no tokens); only when there is
/// does it launch the agent. Disabled by default so existing installs — and
/// users who prefer a Claude Desktop routine — are unaffected; manual "Run now"
/// works regardless of `enabled`.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TidySettings {
    /// Master on/off for the *scheduled* routine (manual runs ignore this).
    #[serde(default)]
    pub enabled: bool,
    /// Which agent CLI to launch: "claude-code" | "opencode".
    #[serde(default = "default_tidy_assignee")]
    pub assignee: String,
    /// Model passed to the agent via `--model`; empty = the agent's default.
    #[serde(default)]
    pub model: String,
    /// Anchor (unix seconds) the interval schedule is phased from. Set to the
    /// current time when the routine is first enabled if still unset.
    #[serde(default)]
    pub anchor: Option<u64>,
    /// Hours between scheduled runs, measured from `anchor`.
    #[serde(default = "default_tidy_interval_hours")]
    pub interval_hours: u32,
    /// Inbox files are only considered once their mtime is at least this many
    /// days old (still-being-edited notes are left alone).
    #[serde(default = "default_tidy_stale_days")]
    pub stale_days: u32,
    /// Inbox subfolders skipped entirely (work-in-progress hold areas).
    #[serde(default = "default_tidy_exclude_dirs")]
    pub exclude_dirs: Vec<String>,
    /// Unix seconds of the last run (scheduled or manual). Drives both the
    /// "slot already consumed" check and the UI's last-run display.
    #[serde(default)]
    pub last_run: Option<u64>,
    /// Agent session id of the last run, persisted so "resume" still targets
    /// the right session after the app restarts (the in-memory run state is
    /// lost then). claude only — opencode mints its own ids.
    #[serde(default)]
    pub last_session_id: Option<String>,
}

fn default_tidy_assignee() -> String {
    "claude-code".into()
}
fn default_tidy_interval_hours() -> u32 {
    24
}
fn default_tidy_stale_days() -> u32 {
    7
}
fn default_tidy_exclude_dirs() -> Vec<String> {
    vec!["_wip".into()]
}

impl Default for TidySettings {
    fn default() -> Self {
        Self {
            enabled: false,
            assignee: default_tidy_assignee(),
            model: String::new(),
            anchor: None,
            interval_hours: default_tidy_interval_hours(),
            stale_days: default_tidy_stale_days(),
            exclude_dirs: default_tidy_exclude_dirs(),
            last_run: None,
            last_session_id: None,
        }
    }
}

/// A window position + size in logical pixels.
#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
pub struct WindowRect {
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
}

/// The main window's saved geometry (T-1275). Unlike [`WindowRect`] the
/// position is in *physical* pixels: it is only ever compared against the
/// monitors' physical work areas, and a logical one would mean different
/// things on monitors with different scale factors. The size is logical, so it
/// survives a change of display scaling.
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub struct MainWindowRect {
    pub x: i32,
    pub y: i32,
    pub width: f64,
    pub height: f64,
}

fn default_true() -> bool {
    true
}

fn default_vscode_cmd() -> String {
    "code".into()
}
fn default_terminal_cmd() -> String {
    "wt -d {path}".into()
}
fn default_agent_cmd() -> String {
    "wt -d {path} powershell -NoExit -Command claude".into()
}
fn default_opencode_cmd() -> String {
    "wt -d {path} powershell -NoExit -Command opencode".into()
}
fn default_herdr_cmd() -> String {
    "herdr".into()
}
fn default_worktree_root() -> String {
    "C:/repos/.worktrees".into()
}
fn default_quick_capture_shortcut() -> String {
    "Ctrl+Alt+N".into()
}
fn default_voice_hotkey() -> String {
    "Ctrl+Shift+Space".into()
}
fn default_voice_model() -> String {
    "small".into()
}
fn default_voice_language() -> String {
    "auto".into()
}
fn default_voice_indicator_placement() -> String {
    "caret".into()
}
fn default_clips_gesture() -> String {
    "ctrl-double".into()
}
fn default_task_language() -> String {
    "en".into()
}
fn default_claude_desktop_mode() -> String {
    "code".into()
}
fn default_schedule_assignee() -> String {
    "claude-code".into()
}
fn default_diagram_list_sort() -> String {
    "updated".into()
}
fn default_ui_locale() -> String {
    "en".into()
}
fn default_meeting_struct_interval_secs() -> u64 {
    120
}
fn default_voice_meetings_dir() -> String {
    "voice/meetings".into()
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            vscode_cmd: default_vscode_cmd(),
            terminal_cmd: default_terminal_cmd(),
            agent_cmd: default_agent_cmd(),
            opencode_cmd: default_opencode_cmd(),
            use_herdr: true,
            herdr_cmd: default_herdr_cmd(),
            autostart: false,
            check_updates: true,
            check_template_updates: true,
            auto_apply_template_updates: true,
            check_memory_setup: true,
            memory_claude_code: true,
            memory_opencode: true,
            secretary_enabled: false,
            ink_enabled: true,
            ink_dir: String::new(),
            vault_path: None,
            worktree_root: default_worktree_root(),
            terminal_embed: false,
            quick_capture_enabled: true,
            quick_capture_shortcut: default_quick_capture_shortcut(),
            quick_capture_rect: None,
            ink_preview_rect: None,
            task_editor_rect: None,
            task_editor_maximized: false,
            main_window_rect: None,
            main_window_maximized: false,
            voice_enabled: true,
            voice_hotkey: default_voice_hotkey(),
            voice_model: default_voice_model(),
            voice_language: default_voice_language(),
            voice_indicator_placement: default_voice_indicator_placement(),
            voice_indicator_position: None,
            voice_system_audio: false,
            clips_enabled: true,
            clips_gesture: default_clips_gesture(),
            clips_rect: None,
            language: default_task_language(),
            response_language_inject: true,
            worktree_guard: false,
            custom_prompt: String::new(),
            prompt_copy_multiline: true,
            claude_desktop_mode: default_claude_desktop_mode(),
            tidy: TidySettings::default(),
            diagram_assignee: default_schedule_assignee(),
            diagram_model: String::new(),
            diagram_confirm: false,
            meeting_struct_interval_secs: default_meeting_struct_interval_secs(),
            meeting_struct_assignee: default_schedule_assignee(),
            meeting_struct_model: String::new(),
            voice_meetings_dir: default_voice_meetings_dir(),
            schedule_export_dir: String::new(),
            ui_locale: default_ui_locale(),
            tab_order: Vec::new(),
            hidden_tabs: Vec::new(),
            diagram_hidden_panels: Vec::new(),
            diagram_collapsed_kinds: Vec::new(),
            diagram_list_sort: default_diagram_list_sort(),
            recurring: Vec::new(),
            docs_roots: Vec::new(),
            notices_read: Vec::new(),
            docs_plantuml_server: String::new(),
            docs_shortcuts: Vec::new(),
            docs_list_pane: false,
            docs_allow_remote_images: false,
            docs_show_hidden: false,
            work_hours: default_work_hours(),
        }
    }
}

fn default_work_hours() -> String {
    "09:00-18:00".to_string()
}

/// One registered document root in the Docs tab (T-0259).
#[derive(Clone, Debug, Default, serde::Serialize, serde::Deserialize, PartialEq)]
pub struct DocsRoot {
    /// Stable id (`D-001`), never reused. It is how a root is addressed across
    /// an edit that changes both its name and its path.
    pub id: String,
    /// Display name in the root picker. Empty = show the folder name.
    #[serde(default)]
    pub name: String,
    /// The shared location, as the team knows it. Forward slashes.
    #[serde(default)]
    pub path: String,
}

/// One entry in the Docs tab's Shortcuts section (T-0276).
///
/// There is no id: a shortcut *is* its path. That is what makes "is this row
/// starred?" a lookup rather than a join, and what lets the star be toggled
/// from a tree row without the tree knowing anything about the bookkeeping.
#[derive(Clone, Debug, Default, serde::Serialize, serde::Deserialize, PartialEq)]
pub struct DocsShortcut {
    /// Absolute path inside a registered root. Forward slashes.
    pub path: String,
    /// Whether it points at a folder. Stored rather than probed, so the list
    /// draws the right icon without touching a share that is offline.
    #[serde(default)]
    pub is_dir: bool,
}

/// One recurring-task rule (T-0110): a task template plus the calendar that
/// says when to stamp it out.
///
/// The schedule is wall-clock ("every weekday at 09:00"), so all evaluation
/// happens in the frontend, which has the machine's local time zone; the
/// backend only stores what the UI hands it. `last_generated` is the fired-slot
/// bookkeeping that keeps one occurrence from being created twice.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RecurringRule {
    /// Stable id (`R-001`), also the suffix of the `recurring/<id>` tag put on
    /// every task the rule generates. Never reused.
    pub id: String,
    #[serde(default = "default_true")]
    pub enabled: bool,
    /// Title of the generated task.
    #[serde(default)]
    pub title: String,
    /// Body of the generated task. Empty = the standard empty sections.
    #[serde(default)]
    pub body: String,
    /// Frontmatter the generated task starts with.
    #[serde(default = "default_recurring_status")]
    pub status: String,
    #[serde(default = "default_recurring_assignee")]
    pub assignee: String,
    #[serde(default)]
    pub project: String,
    #[serde(default = "default_recurring_priority")]
    pub priority: String,
    #[serde(default)]
    pub model: String,
    /// Extra tags on top of the mandatory `recurring/<id>` marker tag.
    #[serde(default)]
    pub tags: Vec<String>,
    #[serde(default)]
    pub confirm: bool,
    #[serde(default)]
    pub worktree: bool,
    /// `due` = occurrence date + this many days; unset = no due date.
    #[serde(default)]
    pub due_offset_days: Option<i32>,
    /// Skip the occurrence entirely while a task from this rule is still open
    /// (status != done, not archived) — "don't add it if it's already there".
    /// The slot is still consumed, so the rule doesn't fire again immediately.
    #[serde(default = "default_true")]
    pub skip_if_open: bool,
    pub schedule: RecurringSchedule,
    /// Unix seconds of the occurrence this rule was last evaluated for
    /// (generated *or* deliberately skipped). Unset = never fired.
    #[serde(default)]
    pub last_generated: Option<u64>,
}

/// When a `RecurringRule` fires. All times are the machine's local wall clock.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RecurringSchedule {
    /// "daily" | "weekly" | "monthly".
    #[serde(default = "default_recurring_kind")]
    pub kind: String,
    /// daily: fire every N days counted from `start_date`.
    #[serde(default = "default_interval_days")]
    pub interval_days: u32,
    /// weekly: weekdays to fire on, 0 = Sunday .. 6 = Saturday.
    #[serde(default)]
    pub weekdays: Vec<u32>,
    /// monthly: day of month, clamped to the last day of shorter months.
    #[serde(default = "default_day_of_month")]
    pub day_of_month: u32,
    /// Time of day, "HH:MM" (24h, local).
    #[serde(default = "default_recurring_time")]
    pub time: String,
    /// `YYYY-MM-DD`; no occurrence before this date. Empty = no lower bound.
    #[serde(default)]
    pub start_date: String,
}

fn default_recurring_status() -> String {
    "todo".into()
}
fn default_recurring_assignee() -> String {
    "me".into()
}
fn default_recurring_priority() -> String {
    "medium".into()
}
fn default_recurring_kind() -> String {
    "daily".into()
}
fn default_interval_days() -> u32 {
    1
}
fn default_day_of_month() -> u32 {
    1
}
fn default_recurring_time() -> String {
    "09:00".into()
}

/// One schedule note as the picker sees it — enough to choose a file without
/// reading every note's body.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ScheduleFile {
    /// Absolute path, forward slashes.
    pub path: String,
    /// Owning project slug (the `projects/<slug>/` folder name).
    pub project: String,
    pub title: String,
    /// `YYYY-MM-DD..YYYY-MM-DD` display range from the frontmatter.
    pub range: String,
    pub updated: String,
}

/// A schedule note's full text: the shared note document (T-1221). The element
/// notation is interpreted on the frontend (see `schedule.rs` module docs), so
/// the backend hands over the whole file and the mtime that guards the next
/// write.
pub type ScheduleDoc = crate::vault_note_doc::NoteDoc;

/// One mindmap note as the picker sees it — enough to choose a file without
/// reading every note's body.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MindmapFile {
    /// Absolute path, forward slashes.
    pub path: String,
    /// Owning project slug (the `projects/<slug>/` folder name).
    pub project: String,
    pub title: String,
    pub updated: String,
}

/// A mindmap note's full text: the shared note document (T-1221). The node
/// notation is interpreted on the frontend (see `mindmap.rs` module docs), so
/// the backend hands over the whole file and the mtime that guards the next
/// write.
pub type MindmapDoc = crate::vault_note_doc::NoteDoc;

/// One subfolder of a vault project, with how much is in it. Folders the
/// documented layout does not name are included too — an undocumented folder
/// is a finding, not something to hide.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VaultProjectFolder {
    pub name: String,
    /// Notes (`*.md`) in the folder, or files of any type for `attachments/`.
    pub count: usize,
    /// False when the documented layout does not name this folder.
    pub known: bool,
}

/// One way a project's folder departs from the layout documented in the
/// vault's CLAUDE.md. Carrying the machine-readable `kind` alongside the
/// human `detail` lets the UI group findings without re-parsing prose.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VaultProjectIssue {
    /// missing-file | missing-folder | loose-task-note | unknown-folder |
    /// backlog-entry-missing | duplicate-slug
    pub kind: String,
    /// warn | info
    pub severity: String,
    /// The path or name the finding is about, relative to the project folder.
    pub target: String,
}

/// One shared space a project reads from or files things into — a team
/// knowledge base that lives outside the vault, recorded as a note in the
/// project's `shared/` folder (T-0239).
///
/// The folder is the registry: these are read off the notes themselves rather
/// than out of a list in `_index.md`, the same way `schedules/` and
/// `mindmaps/` work, so there is only ever one place to keep in sync.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SharedSpace {
    /// File stem of the note — the id the UI keys rows on.
    pub name: String,
    /// Absolute path of the note, forward slashes.
    pub path: String,
    /// `title` from the note, falling back to the file stem.
    pub title: String,
    /// network-drive | google-drive | onedrive | sharepoint | other. Empty
    /// when the note does not say; the UI shows it as unlabelled rather than
    /// guessing one from the location.
    pub kind: String,
    /// The place's canonical address: a UNC path, a local sync path, or a URL.
    pub location: String,
    /// Free-text note on how to reach it from this machine. Empty when unset.
    pub access: String,
    /// read-only | export-ok. A note that does not say, or says something
    /// unrecognised, reads as `read-only`: for a place someone else's team
    /// owns, the conservative answer is the only safe default.
    pub direction: String,
    /// `surveyed:` — when the recorded rules were last checked against
    /// reality. Empty when the note does not say, which the UI treats the
    /// same as long overdue.
    pub surveyed: String,
}

/// A vault project (`projects/<slug>/`) as the Projects tab sees it: what the
/// folder holds, and where it departs from the documented layout.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VaultProject {
    /// Stripped identity — every other command takes this, never `folder`
    /// (T-0278). A folder may carry a `NNNN-` sort prefix; the slug is what
    /// is left once that prefix is removed, and is what a task's `project:`
    /// and a backlog item's `project:` both name.
    pub slug: String,
    /// The folder name exactly as it sits under `projects/` (or
    /// `archive/projects/`) — `slug` with its `NNNN-` prefix, if it has one,
    /// put back. Shown next to the slug so the owner can see the sort prefix
    /// without opening the folder (T-0278).
    pub folder: String,
    /// The `NNNN-` sort prefix, parsed from `folder`. `None` for a project
    /// folder that predates T-0278 and was never renumbered; such a project
    /// sorts after every numbered one in name order.
    pub number: Option<u32>,
    /// `title` from README.md, falling back to the slug.
    pub name: String,
    /// `alias` from README.md: the short label session names use in place of
    /// the slug (T-0561). Empty when unset; display only, never a key.
    #[serde(default)]
    pub alias: String,
    /// Absolute path, forward slashes.
    pub path: String,
    /// `status` from README.md (active | paused | done); empty when unset.
    pub status: String,
    /// Registered repositories this project belongs to, from the `repos:` key
    /// of `_index.md` (or README.md), in file order. Empty when the project
    /// has no repo; the first entry is the default one (T-0216).
    pub repos: Vec<String>,
    /// `description` from README.md, or the first prose paragraph when unset.
    pub summary: String,
    /// Newest mtime under the folder, in unix seconds.
    pub updated: u64,
    pub folders: Vec<VaultProjectFolder>,
    pub issues: Vec<VaultProjectIssue>,
    /// True when the folder lives under `archive/projects/` instead.
    pub archived: bool,
    /// `pinned:` from `_index.md` — the project is held at the top of the
    /// list. Kept in the vault rather than in the machine config because a
    /// project belongs to the vault, so a second PC that clones it gets the
    /// pins back; the Repos tab's `favorite` is machine-local for the
    /// opposite reason — a repository path is machine-specific (T-0231).
    pub pinned: bool,
    /// `order:` from `_index.md` — manual sort position within its group.
    /// A float, so one drag rewrites one project's note instead of
    /// renumbering every one of them, exactly as a task's `order` works.
    /// `None` sorts last, by slug.
    pub order: Option<f64>,
    /// The team knowledge bases outside the vault this project is tied to,
    /// read from the notes in `shared/` in file order. Empty when the project
    /// has none registered (T-0239).
    pub shared: Vec<SharedSpace>,
}

/// One backlog item as the task editor's picker sees it — enough to choose
/// one without reading the notes inside it (T-0253).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BacklogItem {
    /// `B-NNN`, as a task's `backlog:` records it.
    pub id: String,
    pub title: String,
    /// idea | ready | doing | done | dropped. Empty when the item's entry note
    /// is missing or says nothing.
    pub status: String,
    /// True when the item is a folder of notes (always true since T-0321).
    pub folder: bool,
}

/// A task's frontmatter fields plus location and body — the app's view of
/// one `tasks/<id> <title>.md` file in the vault.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Task {
    pub id: String,
    pub title: String,
    /// inbox | todo | doing | review | done
    pub status: String,
    /// me | claude-code | opencode
    pub assignee: String,
    #[serde(default)]
    pub project: String,
    /// `B-NNN` of the backlog item in `projects/<project>/backlog/` this task
    /// belongs to; empty when the task stands alone. The link runs this way
    /// only — the item never lists its tasks, because two hand-maintained
    /// copies of one relationship drift apart (T-0253).
    #[serde(default)]
    pub backlog: String,
    /// low | medium | high
    pub priority: String,
    /// AI model passed to the agent CLI via `--model` on task launches
    /// (e.g. "opus", "sonnet", "anthropic/claude-sonnet-4-5"); empty = the
    /// agent's own default.
    #[serde(default)]
    pub model: String,
    /// Manual sort position within a status column (kanban). Fractional so a
    /// single reorder only rewrites the moved task's file; unset on tasks
    /// that were never manually ordered (they sort after ordered ones, by id).
    #[serde(default)]
    pub order: Option<f64>,
    #[serde(default)]
    pub due: String,
    /// Planned start time (`YYYY-MM-DD HH:MM`, local time). Empty when unscheduled.
    #[serde(default)]
    pub scheduled: String,
    /// Optional estimated duration in minutes (positive integer). Absent when unset.
    #[serde(default)]
    pub duration: Option<u32>,
    #[serde(default)]
    pub tags: Vec<String>,
    /// Hidden from the board by default; absent in frontmatter means false.
    #[serde(default)]
    pub archived: bool,
    /// Confirm/plan-first mode: when true, an agent launched for this task is
    /// told to draft a plan and get the user's approval before executing
    /// (rather than running autonomously), and the CLI is started without
    /// auto-approve flags. Absent in frontmatter means false.
    #[serde(default)]
    pub confirm: bool,
    /// git worktree mode: when true, an agent launched for this task works in a
    /// dedicated git worktree instead of the repository's main working tree, so
    /// parallel tasks don't collide. Absent in frontmatter means false.
    #[serde(default)]
    pub worktree: bool,
    /// Waiting on something external: the task is still at its current
    /// `status` but cannot move until someone else acts (a reply, a review,
    /// a delivery). Orthogonal to `status` on purpose — a task can be blocked
    /// in any column. Absent in frontmatter means false.
    #[serde(default)]
    pub blocked: bool,
    /// One-line summary of what the task is waiting on; the longer story
    /// belongs in the body. Empty when not blocked.
    #[serde(default)]
    pub blocked_note: String,
    /// `YYYY-MM-DD` the task became blocked, so the board can show how long it
    /// has been stalled. Empty when not blocked.
    #[serde(default)]
    pub blocked_since: String,
    /// Ids of tasks that must reach `review` or `done` before this one can be
    /// started. Unlike `blocked` this is not a flag anyone sets by hand: whether
    /// the task is waiting is derived from the predecessors' `status` each time,
    /// so it clears itself when they get there. Empty when the task has none.
    #[serde(default)]
    pub depends_on: Vec<String>,
    pub created: String,
    pub updated: String,
    /// `YYYY-MM-DD HH:MM` (local time) the task's `status` last changed to
    /// `done`. Empty when the task is not done, or was done before T-0727
    /// without a recorded time. Written by `update_task` on the transition
    /// itself — never invented afterwards — and cleared when the status moves
    /// away from `done` again.
    #[serde(default)]
    pub completed: String,
    /// Absolute path to the task's Markdown file (forward slashes).
    pub file: String,
    /// Full body text after the closing frontmatter delimiter, verbatim.
    pub body: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
pub enum SortMode {
    #[default]
    Name,
    Recent,
}

/// Everything persisted to disk.
#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct Config {
    #[serde(default)]
    pub version: u32,
    #[serde(default)]
    pub projects: Vec<Project>,
    #[serde(default)]
    pub presets: Vec<Preset>,
    /// Paths selected when the app was last closed (restored on startup).
    #[serde(default)]
    pub selected: Vec<String>,
    #[serde(default)]
    pub settings: Settings,
    #[serde(default)]
    pub sort: SortMode,
}

/// Live git information for one project (not persisted).
#[derive(Debug, Clone, Default, Serialize)]
pub struct GitInfo {
    pub is_repo: bool,
    pub branch: String,
    pub detached: bool,
    pub has_upstream: bool,
    pub ahead: u32,
    pub behind: u32,
    /// Number of uncommitted changed entries (staged + unstaged + untracked).
    pub changes: u32,
    pub branches: Vec<String>,
    pub error: Option<String>,
}

/// One git worktree of a registered repo (not persisted). Task worktrees are
/// created by agents on a `task/<id>` branch; `task_id` is derived from that
/// branch name.
#[derive(Debug, Clone, Serialize)]
pub struct Worktree {
    /// Absolute path of the worktree (forward slashes).
    pub path: String,
    /// Absolute path of the owning repo (the registered project path).
    pub repo_path: String,
    /// Display name of the owning repo.
    pub repo_name: String,
    /// Checked-out branch (short name); empty when detached or bare.
    pub branch: String,
    pub head: String,
    /// True for the repo's primary working tree (not a task worktree).
    pub is_main: bool,
    pub bare: bool,
    pub locked: bool,
    pub detached: bool,
    /// Has uncommitted or untracked changes (only computed for linked worktrees).
    pub dirty: bool,
    /// Task id parsed from a `task/<id>` branch, if any.
    pub task_id: Option<String>,
}

/// A branch/remote/tag/HEAD decoration attached to a commit.
#[derive(Debug, Clone, Serialize)]
pub struct CommitRef {
    pub name: String,
    /// "branch" | "remote" | "tag" | "head"
    pub kind: String,
    pub is_head: bool,
}

/// One row of `git log` output.
#[derive(Debug, Clone, Serialize)]
pub struct CommitEntry {
    pub hash: String,
    pub parents: Vec<String>,
    pub author: String,
    pub date: i64,
    pub refs: Vec<CommitRef>,
    pub subject: String,
}

/// One changed file within a commit, for the graph view's diff panel.
#[derive(Debug, Clone, Serialize)]
pub struct CommitFileChange {
    pub path: String,
    /// Original path for renames/copies.
    pub old_path: Option<String>,
    /// Single-letter status: "A" | "M" | "D" | "R" | "C" | "T" | "U" (untracked).
    pub status: String,
    /// Added/removed line counts; `None` for binary files.
    pub additions: Option<u32>,
    pub deletions: Option<u32>,
}

/// A page of commit history plus repo-level context for the graph view.
#[derive(Debug, Clone, Default, Serialize)]
pub struct GitLog {
    pub commits: Vec<CommitEntry>,
    pub head: String,
    pub current_branch: String,
    pub uncommitted: u32,
    pub has_more: bool,
}

/// A local branch checked out in a linked worktree. Git refuses to check the
/// same branch out in the main working tree at the same time, so the branch
/// switcher shows these as unavailable instead of letting the switch fail.
#[derive(Debug, Clone, Serialize)]
pub struct BranchWorktree {
    /// Short branch name.
    pub branch: String,
    /// Absolute path of the worktree (forward slashes).
    pub path: String,
    /// Task id parsed from a `task/<id>` branch, if any.
    pub task_id: Option<String>,
}

/// Local and remote branch names for the graph-view branch switcher.
#[derive(Debug, Clone, Default, Serialize)]
pub struct BranchList {
    pub local: Vec<String>,
    pub remote: Vec<String>,
    pub current: String,
    /// Branches unavailable because a linked worktree has them checked out.
    pub worktrees: Vec<BranchWorktree>,
}

/// A graph-view git operation. Parameters vary per kind, so this is dispatched
/// via a tagged enum rather than a free-form op string (see `git_op`).
#[derive(Debug, Clone, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum GraphOp {
    Checkout {
        branch: String,
    },
    CheckoutCommit {
        hash: String,
    },
    DiscardChanges {
        include_untracked: bool,
    },
    CreateBranch {
        name: String,
        hash: String,
        checkout: bool,
    },
    DeleteBranch {
        name: String,
        force: bool,
    },
    Merge {
        branch: String,
    },
    Rebase {
        branch: String,
    },
    Push,
    Pull,
    Fetch,
    Reset {
        hash: String,
        mode: String,
    },
    CherryPick {
        hash: String,
    },
    CreateTag {
        name: String,
        hash: String,
    },
    DeleteTag {
        name: String,
    },
}

/// Health snapshot of the shared Raw Input keyboard listener (`rawkey.rs`),
/// shown by the settings screen so a "the Alt gesture stopped working" report
/// can be diagnosed without a rebuild. Durations are milliseconds, and `None`
/// means "never happened".
#[derive(Debug, Clone, Default, Serialize)]
pub struct InputListenerDiagnostics {
    /// Whether the listener thread is up at all.
    pub running: bool,
    /// Features currently listening (`ink`, `clips`).
    pub consumers: Vec<String>,
    /// How long the current listener has been registered.
    pub uptime_ms: Option<u64>,
    /// Time since the last observed key transition. A large value while the
    /// user is actively typing is the signature of a dead registration.
    pub last_input_ms_ago: Option<u64>,
    pub input_count: u64,
    pub reregistrations: u64,
    pub restarts: u64,
    /// Times the external watchdog rebuilt a dead listener thread or a
    /// registration that no longer pointed at the listener.
    pub rebuilds: u64,
    /// Why the last automatic rebuild happened (`listener-thread-died`,
    /// `registration-lost`, `manual-restart`).
    pub last_rebuild_reason: Option<String>,
    pub last_reregister_ms_ago: Option<u64>,
    /// Why the last re-registration happened (`session-change`, `watchdog`, ...).
    pub last_reregister_reason: Option<String>,
    pub last_error: Option<String>,
    /// A window of an elevated process is in the foreground, so UIPI is
    /// withholding every key from this process — not a listener fault.
    pub elevated_foreground: bool,
}

#[cfg(test)]
mod settings_parity_tests {
    use super::Settings;
    use std::collections::BTreeSet;

    /// Extracts the matching `{ ... }` body for `interface Settings` out of a
    /// TypeScript source string via simple brace counting from the first
    /// occurrence of `interface Settings {`. Returns `None` if the interface
    /// isn't found or the braces never balance.
    fn extract_interface_body(source: &str, interface_name: &str) -> Option<String> {
        let needle = format!("interface {interface_name} {{");
        let start = source.find(&needle)? + needle.len();
        let mut depth = 1i32;
        let mut end = start;
        for (i, ch) in source[start..].char_indices() {
            match ch {
                '{' => depth += 1,
                '}' => {
                    depth -= 1;
                    if depth == 0 {
                        end = start + i;
                        break;
                    }
                }
                _ => {}
            }
        }
        if depth != 0 {
            return None;
        }
        Some(source[start..end].to_string())
    }

    /// Strips `/* ... */` block comments (including `/** ... */` JSDoc), then
    /// `// ...` line comments, then reads one field name per remaining
    /// non-empty line (text before `:` or `?:`). Deliberately simple — this
    /// only needs to handle the flat `Settings` interface, which has no
    /// nested braces or inline object types.
    fn field_names(body: &str) -> BTreeSet<String> {
        let mut no_block_comments = String::with_capacity(body.len());
        let mut rest = body;
        while let Some(start) = rest.find("/*") {
            no_block_comments.push_str(&rest[..start]);
            rest = match rest[start..].find("*/") {
                Some(end) => &rest[start + end + 2..],
                None => "",
            };
        }
        no_block_comments.push_str(rest);

        no_block_comments
            .lines()
            .filter_map(|line| {
                let line = match line.find("//") {
                    Some(idx) => &line[..idx],
                    None => line,
                };
                let line = line.trim();
                if line.is_empty() {
                    return None;
                }
                let name = line.split(':').next().unwrap_or("").trim();
                let name = name.trim_end_matches('?');
                if name.is_empty() || !name.chars().all(|c| c.is_ascii_alphanumeric() || c == '_') {
                    return None;
                }
                Some(name.to_string())
            })
            .collect()
    }

    /// Guards against the exact regression in T-0064: a field added to the TS
    /// `Settings` type (`src/types.ts`) without a matching field in the Rust
    /// `Settings` struct is silently dropped by serde on every save, with no
    /// compiler or `cargo test`/`npm run build` error otherwise. Skips (does
    /// not fail) when `src/types.ts` can't be found, e.g. in a packaging
    /// context where the frontend source isn't checked out alongside
    /// `src-tauri/`.
    #[test]
    fn settings_field_parity_with_types_ts() {
        let ts_path = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../src/types.ts");
        let Ok(source) = std::fs::read_to_string(&ts_path) else {
            eprintln!(
                "skipping settings_field_parity_with_types_ts: could not read {}",
                ts_path.display()
            );
            return;
        };
        let Some(body) = extract_interface_body(&source, "Settings") else {
            eprintln!(
                "skipping settings_field_parity_with_types_ts: no `interface Settings {{ ... }}` found in {}",
                ts_path.display()
            );
            return;
        };
        let ts_fields = field_names(&body);

        let rust_value = serde_json::to_value(Settings::default()).expect("serialize Settings");
        let rust_fields: BTreeSet<String> = rust_value
            .as_object()
            .expect("Settings serializes to an object")
            .keys()
            .cloned()
            .collect();

        let missing_in_rust: Vec<_> = ts_fields.difference(&rust_fields).collect();
        let missing_in_ts: Vec<_> = rust_fields.difference(&ts_fields).collect();

        assert!(
            missing_in_rust.is_empty() && missing_in_ts.is_empty(),
            "Settings field mismatch between src-tauri/src/models.rs and src/types.ts:\n\
             fields in src/types.ts but missing from Rust Settings: {missing_in_rust:?}\n\
             fields in Rust Settings but missing from src/types.ts: {missing_in_ts:?}"
        );
    }
}
