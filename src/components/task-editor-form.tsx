// The task editor's whole content: header, fields, and footer.
//
// It fills the task editor window (src/task-editor/, src-tauri/src/
// task_editor.rs) rather than a dialog inside the board, so it lays itself out
// against the window — `h-screen`, a header that stands in for the window's
// title bar, and a body that hands its spare height to the
// Description/Plan/Results pane. Resizing the window is therefore how the
// description is made bigger; there is no full-screen toggle to do it with.
//
// The component owns the draft and the autosave debounce; everything that
// touches the vault or another process is a prop, so the window around it
// decides how failures are reported.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { ChevronDown, Gem, Plus, X } from "lucide-react";
import { api } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { BACKLOG_STATUS_LABEL_KEY, TASK_ASSIGNEE_LABEL_KEY, TASK_STATUS_LABEL_KEY } from "@/lib/i18n/labels";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Hint } from "@/components/ui/hint";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Markdown } from "@/components/ui/markdown";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Combobox } from "@/components/ui/combobox";
import { ModelCombobox } from "@/components/model-combobox";
import { Switch } from "@/components/ui/switch";
import { DatePicker } from "@/components/ui/date-picker";
import { DateTimePicker } from "@/components/ui/date-time-picker";
import { Textarea } from "@/components/ui/textarea";
import { ClaudeDesktopButton } from "@/components/claude-desktop-button";
import { CopyPromptButton } from "@/components/copy-prompt-button";
import { LaunchAgentButton } from "@/components/launch-agent-button";
import { OpenInObsidianButton } from "@/components/open-in-obsidian-button";
import { PriorityBadge } from "@/components/priority-badge";
import { TaskDependsOnField } from "@/components/task-depends-on-field";
import { formatLocalDateTime, parseLocalDateTime } from "@/lib/date-time";
import { todayString } from "@/lib/task-blocked";
import { buildBody, parseBody } from "@/lib/task-body";
import {
  backlogOptionDetails,
  draftFromTask,
  mergeExternalTask,
  projectOptionDetails,
  type DraftField,
  type TaskDraft,
} from "@/lib/task-editor-fields";
import type { BacklogItem, Task, TaskAssignee, TaskStatus } from "@/types";

/** The views the shared pane switches between: the markdown body sections.
 *  Optional frontmatter (due, tags, blocked) lives in its own collapsible
 *  section above, not in a tab. */
type PaneTab = "description" | "plan" | "results";

const EMPTY_DRAFT: TaskDraft = {
  title: "",
  status: "inbox",
  assignee: "me",
  project: "",
  backlog: "",
  priority: "medium",
  model: "",
  // Confirm mode is on by default (T-0285): the point of it is to have the
  // agent give its own read on the request before it starts, which is worth
  // having on almost every task. Only this new-task draft defaults on — an
  // existing task file with no `confirm:` key still means off, so the meaning
  // of every task written before this does not flip.
  confirm: true,
  worktree: false,
  blocked: false,
  blockedNote: "",
  blockedSince: "",
  dependsOn: "",
  due: "",
  scheduled: "",
  duration: "",
  tags: "",
  content: "",
};

const STATUSES: TaskStatus[] = ["inbox", "todo", "doing", "review", "done"];
const ASSIGNEES: TaskAssignee[] = ["me", "claude-code", "opencode"];

const CREATE_DRAFT_KEY = "workhub:task-draft:create";

function loadCreateDraft(): TaskDraft | null {
  try {
    const raw = localStorage.getItem(CREATE_DRAFT_KEY);
    // A draft saved before a field existed lacks it; fill the gap from the
    // empty draft so the form never reads `undefined`.
    return raw ? ({ ...EMPTY_DRAFT, ...JSON.parse(raw) } as TaskDraft) : null;
  } catch {
    return null;
  }
}

function saveCreateDraft(draft: TaskDraft): void {
  try {
    localStorage.setItem(CREATE_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Storage can be unavailable or full; ignore silently.
  }
}

function clearCreateDraft(): void {
  try {
    localStorage.removeItem(CREATE_DRAFT_KEY);
  } catch {
    // Ignore storage errors.
  }
}

interface Props {
  mode: "create" | "edit";
  task: Task | null;
  knownProjects: string[];
  /** Folder name of each known project, keyed by slug. Lets the picker draw
   *  each project's `NNNN-` sort number; absent, the list renders exactly as
   *  it did before (T-0282). */
  projectFolders?: Record<string, string>;
  /** Vault root, used to read the selected project's backlog items. Without
   *  it the item picker is simply not offered (T-0253). */
  vaultPath?: string;
  /** A failure from the window around the form (create, autosave, settings),
   *  shown next to the form's own action errors. */
  error?: string | null;
  /** Closes the editor. The window hides rather than unmounting. */
  onClose: () => void;
  /** Called once when the user confirms creation of a new task. Returns the
   *  created task (null on failure) so follow-up actions can target its file. */
  onCreate?: (draft: TaskDraft) => Promise<Task | null>;
  /** Called while editing an existing task, both on idle and on close. The
   *  dirty set is what it may write — fields the user did not touch stay
   *  owned by the vault (board moves, agent writes). Returns whether the
   *  write reached the vault; `false` keeps those fields dirty for the next
   *  save. Never rejects. */
  onAutoSave?: (draft: TaskDraft, dirty: ReadonlySet<DraftField>) => Promise<boolean>;
  /** Launches an agent for the edited task; flushed edits are read from disk. */
  /** Resolve `false` when the launch was called off (a declined confirmation):
   *  the form then stays open instead of closing as if the agent had started. */
  onLaunchAgent?: (task: Task) => Promise<unknown>;
  /** Copies the agent prompt for the edited task to the clipboard. */
  onCopyTaskPrompt?: (task: Task) => Promise<unknown>;
  onSendToClaudeDesktop?: (task: Task) => Promise<unknown>;
  /** `claude_desktop_mode` setting, shown in the send button's tooltip. */
  claudeDesktopMode?: string;
}

export function TaskEditorForm({
  mode,
  task,
  knownProjects,
  projectFolders,
  vaultPath,
  error,
  onClose,
  onCreate,
  onAutoSave,
  onLaunchAgent,
  onCopyTaskPrompt,
  onSendToClaudeDesktop,
  claudeDesktopMode,
}: Props) {
  const t = useT();
  const [draft, setDraft] = useState<TaskDraft>(EMPTY_DRAFT);
  // Fields the user has touched since the draft was seeded, and have not yet
  // been confirmed written. Autosave (idle and on close) writes only these —
  // the task can be moved or rewritten outside this window while it is open,
  // and a full-field write-back would revert that (T-0214).
  const dirtyFieldsRef = useRef<Set<DraftField>>(new Set());
  /** The one way field edits reach the draft: folds the patch in and marks
   *  every touched field dirty. */
  const update = useCallback((patch: Partial<TaskDraft>) => {
    for (const key of Object.keys(patch) as DraftField[]) {
      dirtyFieldsRef.current.add(key);
    }
    setDraft((prev) => ({ ...prev, ...patch }));
  }, []);

  // Description shows a rendered markdown preview (URLs clickable) until the
  // user clicks into it to edit — an Obsidian-like reading/editing toggle.
  const [descEditing, setDescEditing] = useState(false);
  // Which of Description / Plan / Results the shared pane is showing. Only
  // Description is editable — Plan is the approval record and Results are the
  // agent's report, both written in Obsidian and only ever displayed here.
  const [pane, setPane] = useState<PaneTab>("description");
  // The Optional frontmatter section below Project/Backlog. Closed by
  // default so the Description pane keeps its height; opened automatically
  // while anything in it is set.
  const [optionalOpen, setOptionalOpen] = useState(false);
  // Error from the "open in Obsidian" flows (e.g. Obsidian not installed) and
  // from the agent hand-offs; shown inline so the editor can stay open for the
  // user to read it.
  const [actionError, setActionError] = useState<string | null>(null);
  // Guards the create buttons against double-submits while creation runs.
  const [creating, setCreating] = useState(false);
  // Id of the task the draft was loaded from. The board stays clickable while
  // this window is open, so another task can be opened into it at any moment;
  // the `task` prop then points somewhere else and the form must be re-seeded
  // — otherwise the next autosave would write the old task's fields onto the
  // new task's file.
  const draftTaskIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (mode === "edit" && task) {
      if (draftTaskIdRef.current === task.id) {
        // Same task, fresher snapshot: the editor window also listens to
        // `tasks-changed` (editor-app.tsx), so a board drag, an agent's write
        // or an Obsidian edit lands here while the form is open. Fold in what
        // the user has not touched — the dirty set is what autosave writes,
        // so untouched fields follow the vault instead of reverting it.
        setDraft((prev) =>
          mergeExternalTask(prev, draftFromTask(task), dirtyFieldsRef.current) ?? prev,
        );
        return;
      }
      draftTaskIdRef.current = task.id;
      const seeded = draftFromTask(task);
      setDraft(seeded);
      setOptionalOpen(
        Boolean(seeded.due || seeded.scheduled || seeded.duration || seeded.tags.trim() || seeded.blocked || seeded.dependsOn),
      );
    } else {
      draftTaskIdRef.current = null;
      const loaded = loadCreateDraft() ?? EMPTY_DRAFT;
      setDraft(loaded);
      setOptionalOpen(
        Boolean(loaded.due || loaded.scheduled || loaded.duration || loaded.tags.trim() || loaded.blocked || loaded.dependsOn),
      );
    }
    dirtyFieldsRef.current = new Set();
    setDescEditing(false);
    setPane("description");
    setActionError(null);
    setCreating(false);
    skipAutoSaveOnCloseRef.current = false;
  }, [mode, task]);

  // `resultRaw` always starts with the "## Results" header. The tab is already
  // labelled Results, so the header is dropped rather than repeated — and what
  // is left doubles as the emptiness test.
  const results = task
    ? parseBody(task.body).resultRaw.replace(/^##\s*Results\s*/i, "").trim()
    : "";
  const hasResults = results.length > 0;
  // Plan is already trimmed by parseBody, so a simple non-empty check suffices.
  const plan = task ? parseBody(task.body).plan : "";
  const hasPlan = plan.length > 0;

  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const draftRef = useRef(draft);
  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);
  // After a successful agent launch we close the editor so the user does not
  // later dismiss it and flush a stale draft (e.g. the old status) back to disk,
  // overwriting the agent's own edits. This ref suppresses the autosave-on-close
  // path in that specific case.
  const skipAutoSaveOnCloseRef = useRef(false);

  // Create mode: persist the draft to localStorage until the user confirms.
  useEffect(() => {
    if (mode !== "create") return;
    const timer = setTimeout(() => saveCreateDraft(draft), 500);
    return () => clearTimeout(timer);
  }, [draft, mode]);

  // Edit mode: auto-save to the task file shortly after the user stops
  // editing — only the dirty fields, and only when there are any. A save that
  // reached the vault retires those fields, unless the user kept typing into
  // one while the write was in flight (the draft then differs from what the
  // write carried, and the field stays dirty for the next save).
  useEffect(() => {
    if (mode !== "edit" || !onAutoSave || !draft.title.trim()) return;
    if (dirtyFieldsRef.current.size === 0) return;
    const pending = new Set(dirtyFieldsRef.current);
    const written = draft;
    autoSaveTimerRef.current = setTimeout(() => {
      autoSaveTimerRef.current = null;
      void onAutoSave(written, pending).then((saved) => {
        if (!saved) return;
        for (const f of pending) {
          if (draftRef.current[f] === written[f]) {
            dirtyFieldsRef.current.delete(f);
          }
        }
      });
    }, 1000);
    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
        autoSaveTimerRef.current = null;
      }
    };
  }, [draft, mode, onAutoSave]);

  // A task saved before the picker was narrowed to vault projects may name
  // something no project answers to (a repo name, a typo). Keep that value
  // selectable so opening the editor does not silently blank it, and flag it
  // below the field rather than dressing up the option — a decorated label
  // would have to be un-decorated on the way back out, and a slip there
  // rewrites the task's project (T-0219).
  const projectUnregistered =
    draft.project.trim().length > 0 && !knownProjects.includes(draft.project);
  const projectOptions = useMemo(
    () => (projectUnregistered ? [...knownProjects, draft.project] : knownProjects),
    [knownProjects, projectUnregistered, draft.project],
  );
  // The sort number beside each project, and the folder name under the field
  // once one is picked — the trigger is half-width and truncates, so the line
  // below is where the full folder name fits (same shape as the backlog item's
  // title line). An unregistered value has no folder and draws bare.
  const projectDetails = useMemo(
    () => projectOptionDetails(projectFolders ?? {}),
    [projectFolders],
  );
  const selectedProjectFolder = projectFolders?.[draft.project.trim()] ?? "";

  // A backlog item belongs to a project, so the picker follows the project
  // field: change the project and the items are re-read for it. Switching
  // project also clears the item, since a `B-NNN` from the old project would
  // point at nothing (T-0253).
  // Every task, for the predecessor picker. Read once per open; the picker only
  // needs ids, titles and statuses, which change rarely while a form is open.
  const [allTasks, setAllTasks] = useState<Task[]>([]);
  useEffect(() => {
    if (!vaultPath) return;
    let cancelled = false;
    api
      .listTasks(vaultPath)
      .then((list) => {
        if (!cancelled) setAllTasks(list);
      })
      .catch(() => {
        if (!cancelled) setAllTasks([]);
      });
    return () => {
      cancelled = true;
    };
  }, [vaultPath, task?.id]);
  const [backlogItems, setBacklogItems] = useState<BacklogItem[]>([]);
  const [backlogLoading, setBacklogLoading] = useState(false);
  const project = draft.project.trim();
  useEffect(() => {
    if (!vaultPath || !project) {
      setBacklogItems([]);
      return;
    }
    let cancelled = false;
    setBacklogLoading(true);
    api
      .listBacklogItems(vaultPath, project)
      .then((items) => {
        if (!cancelled) setBacklogItems(items);
      })
      // A project whose folder is missing or unreadable leaves the picker
      // empty rather than failing the form — the task is still editable.
      .catch(() => {
        if (!cancelled) setBacklogItems([]);
      })
      .finally(() => {
        if (!cancelled) setBacklogLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [vaultPath, project]);

  // Same reasoning as `projectUnregistered`: a task may name an item that has
  // since been renamed or dropped. Keep the value selectable and say so,
  // rather than blanking it the moment the editor opens.
  const backlogUnknown =
    draft.backlog.trim().length > 0 && !backlogItems.some((i) => i.id === draft.backlog);
  const backlogOptions = useMemo(
    () =>
      backlogUnknown
        ? [...backlogItems.map((i) => i.id), draft.backlog]
        : backlogItems.map((i) => i.id),
    [backlogItems, backlogUnknown, draft.backlog],
  );
  const backlogDetails = useMemo(
    () =>
      backlogOptionDetails(backlogItems, (status) => {
        const key = BACKLOG_STATUS_LABEL_KEY[status];
        return key ? t(key) : status;
      }),
    [backlogItems, t],
  );
  const selectedBacklog = backlogItems.find((i) => i.id === draft.backlog);

  const handleProjectChange = useCallback(
    (next: string) => {
      setShowNewItem(false);
      update(draft.backlog ? { project: next, backlog: "" } : { project: next });
    },
    [update, draft.backlog],
  );

  // Creating an item from here is what makes the link worth requiring: if the
  // only way to get one is to go to Obsidian first, the field stays empty and
  // the task's output has nowhere to land (T-0266).
  const [newItemTitle, setNewItemTitle] = useState("");
  const [creatingItem, setCreatingItem] = useState(false);
  // The `New item` input hides behind a + button in the Backlog label row
  // (B-025 rework) — a permanent input cost a full row for a rare action.
  const [showNewItem, setShowNewItem] = useState(false);
  const handleCreateBacklogItem = useCallback(async () => {
    const title = newItemTitle.trim();
    if (!vaultPath || !project || !title || creatingItem) return;
    setCreatingItem(true);
    try {
      const item = await api.createBacklogItem(vaultPath, project, title);
      setBacklogItems((prev) => [...prev, item].sort((a, b) => a.id.localeCompare(b.id)));
      update({ backlog: item.id });
      setNewItemTitle("");
      setShowNewItem(false);
    } catch (e) {
      setActionError(String(e));
    } finally {
      setCreatingItem(false);
    }
  }, [vaultPath, project, newItemTitle, creatingItem, update]);

  const field = (label: string, node: ReactNode, className?: string) => (
    <div className={cn("space-y-1.5", className)}>
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      {node}
    </div>
  );

  const handleModelChange = useCallback((nextModel: string) => {
    update({ model: nextModel });
  }, [update]);

  // Launch-mode toggles only affect AI agent launches, so they are disabled for
  // "me" tasks, which spawn no agent. Confirm mode has its own compact control
  // in the Status/Assignee/Model row (T-0285), so this is the worktree flag's.
  const toggle = (
    label: string,
    description: string,
    checked: boolean,
    onCheckedChange: (v: boolean) => void,
    disabled: boolean,
  ) => (
    <div
      className="flex items-start justify-between gap-2 rounded-md border px-3 py-1.5"
      data-disabled={disabled || undefined}
    >
      <div className="space-y-0.5">
        <label className="text-xs font-medium text-muted-foreground">{label}</label>
        <p className="text-[10px] leading-tight text-muted-foreground/70">{description}</p>
      </div>
      <Switch
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        className="mt-0.5"
      />
    </div>
  );

  // The long-form pane takes whatever height the fields above it leave over,
  // down to a floor: `flex-1` grows it when the window is tall, and the floor
  // is what it shrinks to before the body starts scrolling instead. Making the
  // window bigger is therefore what makes the description bigger.
  const paneShellClass = "flex min-h-[12rem] flex-1 flex-col";
  // Read-only rendering of Plan / Results. Same box as the description
  // preview, so switching tabs does not reflow the form.
  const readerClass =
    "min-h-0 flex-1 min-w-0 overflow-y-auto rounded-md border border-input bg-transparent px-3 py-2 text-sm";

  // Reading/editing toggle, Obsidian-style: rendered markdown until clicked.
  const descriptionPane = descEditing ? (
    <Textarea
      autoFocus
      value={draft.content}
      onChange={(e) => update({ content: e.target.value })}
      onBlur={() => setDescEditing(false)}
      // Fill the pane with a fixed-size scrolling editor rather than the
      // default grow-with-content sizing, which would fight the flex layout.
      // text-sm/leading-relaxed match the Markdown preview this toggles with:
      // the shared Textarea is text-base below the md breakpoint, and the
      // editor window is narrower than that, so clicking to edit would
      // otherwise jump the text from 14px to 16px (T-0247).
      className="min-h-0 flex-1 field-sizing-fixed resize-none text-sm leading-relaxed"
      placeholder={t("taskEditor.description.placeholder")}
    />
  ) : (
    <Hint label={t("taskEditor.description.clickToEdit")}>
      <div
        role="button"
        tabIndex={0}
        onClick={() => setDescEditing(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setDescEditing(true);
          }
        }}
        className={cn("cursor-text hover:border-ring/50", readerClass)}
      >
        {draft.content.trim() ? (
          <Markdown>{draft.content}</Markdown>
        ) : (
          <span className="text-muted-foreground">
            {t("taskEditor.description.placeholder")}
          </span>
        )}
      </div>
    </Hint>
  );

  // What the Optional section holds. Due, tags and the blocked flag live
  // there because they are rarely touched — blocking is normally set from
  // the board, which has its own dialog for it. Anything set lights the
  // trigger's dot and auto-opens the section, so a blocked task never hides
  // why it is blocked behind a closed section.
  // Confirm mode used to be here and moved out to the main row (T-0285) — it
  // is set often enough that hiding it behind a click was the wrong trade.
  // Worktree followed it to the main row (B-025 rework) for the same reason:
  // it is a launch setting, read at a glance before a launch.
  const hasOptionalDetails = Boolean(
    draft.due || draft.scheduled || draft.duration || draft.tags.trim() || draft.blocked || draft.dependsOn,
  );

  const handleClose = useCallback(() => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    if (
      mode === "edit" &&
      onAutoSave &&
      draftRef.current.title.trim() &&
      dirtyFieldsRef.current.size > 0 &&
      !skipAutoSaveOnCloseRef.current
    ) {
      void onAutoSave(draftRef.current, new Set(dirtyFieldsRef.current))
        .catch(() => {})
        .finally(() => onClose());
    } else {
      onClose();
    }
  }, [mode, onAutoSave, onClose]);

  /** Flush the debounced autosave so whatever runs next reads current content,
   *  and hand back the draft the hand-off should use. Every agent hand-off
   *  below starts here. Nothing dirty means nothing to flush — in particular
   *  a launch from an untouched editor does not rewrite the task file. */
  const flushDraft = useCallback(async () => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    const d = draftRef.current;
    if (onAutoSave && d.title.trim() && dirtyFieldsRef.current.size > 0) {
      await onAutoSave(d, new Set(dirtyFieldsRef.current));
    }
    return d;
  }, [onAutoSave]);

  /** The edited task with the draft's launch fields folded in, so a not-yet-
   *  refreshed `task` prop cannot leak a stale title/model/flag into a launch. */
  const taskWithDraft = (base: Task, d: TaskDraft): Task => ({
    ...base,
    title: d.title,
    assignee: d.assignee,
    project: d.project,
    backlog: d.backlog,
    model: d.model,
    confirm: d.confirm,
    worktree: d.worktree,
  });

  // Launch from the editor: flush first, then close, so a later dismiss cannot
  // overwrite the edits the agent is about to make.
  const handleLaunch = useCallback(async () => {
    if (!task || !onLaunchAgent) return;
    const d = await flushDraft();
    try {
      const launched = await onLaunchAgent(taskWithDraft(task, d));
      if (launched === false) return;
    } catch (e) {
      setActionError(String(e));
      return;
    }
    skipAutoSaveOnCloseRef.current = true;
    onClose();
  }, [task, flushDraft, onLaunchAgent, onClose]);

  // Copy the prompt from the editor. Mirrors handleLaunch: the copied prompt is
  // about to be run by an agent that will edit the task file itself, so close
  // without the autosave-on-close. The short delay lets the button's "Copied"
  // feedback show before the editor goes away.
  const handleCopyPrompt = useCallback(async () => {
    if (!task || !onCopyTaskPrompt) return;
    const d = await flushDraft();
    try {
      await onCopyTaskPrompt(taskWithDraft(task, d));
    } catch (e) {
      setActionError(String(e));
      return;
    }
    skipAutoSaveOnCloseRef.current = true;
    setTimeout(() => onClose(), 700);
  }, [task, flushDraft, onCopyTaskPrompt, onClose]);

  // Send the prompt to a new Claude Desktop session. Same flush-then-close
  // dance as handleCopyPrompt (the session may edit the task file), plus the
  // draft's Description is folded into the body: chat mode sends the
  // Description, and it should be the text the user is looking at.
  const handleSendToClaudeDesktop = useCallback(async () => {
    if (!task || !onSendToClaudeDesktop) return;
    const d = await flushDraft();
    try {
      await onSendToClaudeDesktop({
        ...taskWithDraft(task, d),
        body: buildBody(parseBody(task.body), d.content),
      });
    } catch (e) {
      setActionError(String(e));
      return;
    }
    skipAutoSaveOnCloseRef.current = true;
    setTimeout(() => onClose(), 700);
  }, [task, flushDraft, onSendToClaudeDesktop, onClose]);

  // Edit mode: jump to the task file in Obsidian. Mirrors handleLaunch —
  // flush first so Obsidian shows current content, then close without the
  // autosave-on-close so a later dismiss cannot overwrite edits made there.
  const handleOpenInObsidian = useCallback(async () => {
    if (!task) return;
    await flushDraft();
    try {
      await api.openInObsidian(task.file);
    } catch (e) {
      setActionError(String(e));
      return;
    }
    skipAutoSaveOnCloseRef.current = true;
    onClose();
  }, [task, flushDraft, onClose]);

  // Create mode: create the task first (the file must exist before Obsidian
  // can open it), then jump to the new file. On create failure the caller
  // already surfaces the error, so just close.
  const handleCreateAndOpen = useCallback(async () => {
    if (!onCreate) return;
    setCreating(true);
    try {
      clearCreateDraft();
      const created = await onCreate(draftRef.current);
      if (created) {
        try {
          await api.openInObsidian(created.file);
        } catch (e) {
          // Task exists at this point — keep the editor open so the user sees
          // why the jump failed instead of silently closing.
          setActionError(String(e));
          return;
        }
      }
      onClose();
    } finally {
      setCreating(false);
    }
  }, [onCreate, onClose]);

  // Alt+F4 (and any other native close) must still flush the debounced
  // autosave. Rust keeps the window alive on close — it hides instead of
  // destroying (task_editor.rs) — so this handler always gets to run.
  useEffect(() => {
    const unlisten = getCurrentWindow().onCloseRequested(() => handleClose());
    return () => {
      void unlisten.then((f) => f());
    };
  }, [handleClose]);

  const problem = actionError ?? error ?? null;

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background text-foreground">
      {/* The window is undecorated, so the header has to be its title bar:
          drag to move, double-click to toggle maximize.

          `data-tauri-drag-region="deep"` gives both, for the whole subtree,
          with the header's own buttons excluded automatically — Tauri's
          injected handler treats BUTTON/A/INPUT/... as clickable and refuses
          to drag from them. Doing it by hand does not work: `startDragging()`
          hands the gesture to the OS on the first mousedown, so the mouseup
          never reaches the webview and `dblclick` can never fire. Tauri's own
          handler dodges that by branching on `e.detail === 2` inside
          mousedown; reusing it beats reimplementing it. */}
      <header
        data-tauri-drag-region="deep"
        className="flex shrink-0 cursor-move select-none items-center gap-2 border-b px-3 py-2"
      >
        <span className="min-w-0 truncate text-sm font-medium">
          {mode === "create"
            ? t("task.toolbar.newTask")
            : t("taskEditor.header.editTask", { id: task?.id ?? "" })}
        </span>
        <div className="ml-auto flex shrink-0 items-center gap-0.5">
          {mode === "edit" && (
            <>
              {task && (draft.assignee === "claude-code" || draft.assignee === "opencode") && (
                <>
                  {onCopyTaskPrompt && (
                    <CopyPromptButton size="icon-sm" onCopy={handleCopyPrompt} />
                  )}
                  {onSendToClaudeDesktop && (
                    <ClaudeDesktopButton
                      size="icon-sm"
                      mode={claudeDesktopMode === "chat" ? "chat" : "code"}
                      onSend={handleSendToClaudeDesktop}
                    />
                  )}
                  {onLaunchAgent && <LaunchAgentButton size="icon-sm" onLaunch={handleLaunch} />}
                </>
              )}
              <OpenInObsidianButton size="icon-sm" onOpen={handleOpenInObsidian} />
            </>
          )}
          {/* Esc deliberately does not close this window — see task_editor.rs. */}
          <Hint label={t("common.close")}>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-7"
              aria-label={t("common.close")}
              onClick={handleClose}
            >
              <X className="size-3.5" />
            </Button>
          </Hint>
        </div>
      </header>

      {/* min-w-0 keeps wide content (e.g. code blocks) from stretching the
          window; the pre's own overflow-x handles horizontal scrolling. */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <div className="min-h-0 shrink space-y-2 overflow-y-auto px-4 pb-2 pt-3">
        {/* Title carries priority inline on its label row (B-025): a separate
            Priority column cost a whole label row for one badge and broke the
            baseline. Click still cycles low → medium → high → low. */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-medium text-muted-foreground">
              {t("taskEditor.field.title")}
            </label>
            <PriorityBadge
              priority={draft.priority}
              onCycle={(next) => update({ priority: next })}
            />
          </div>
          <Input
            autoFocus
            value={draft.title}
            onChange={(e) => update({ title: e.target.value })}
            className="h-8 text-sm"
            placeholder={t("taskEditor.field.titlePlaceholder")}
          />
        </div>
        {/* Confirm mode sits with Status / Assignee / Model rather than in
            the Details tab (T-0285): it is on for most tasks and is read
            at a glance before a launch, which is the opposite of the rarely
            touched flags the tab was built for. Model takes the wide column —
            it holds the longest values — while Confirm and Worktree shrink to
            their content (B-025 rework). A "me" (human) task launches no AI
            agent, so Model/Confirm/Worktree sit disabled instead; assignee
            changes already clear draft.model, so nothing stale lingers.
            Every control is h-8 so the row shares one baseline. */}
        <div className="grid grid-cols-[1.1fr_1.1fr_1.7fr_auto_auto] gap-2">
          {field(
            t("taskEditor.field.status"),
            <Select
              value={draft.status}
              onValueChange={(v) => update({ status: v as TaskStatus })}
            >
              <SelectTrigger size="sm" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {t(TASK_STATUS_LABEL_KEY[s])}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>,
          )}
          {field(
            t("taskEditor.field.assignee"),
            <Select
              value={draft.assignee}
              onValueChange={(v) =>
                // Clear the model when the assignee changes — model catalogs
                // differ per agent, so a stale carry-over is never valid.
                update({ assignee: v as TaskAssignee, model: "" })
              }
            >
              <SelectTrigger size="sm" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ASSIGNEES.map((a) => (
                  <SelectItem key={a} value={a}>
                    {t(TASK_ASSIGNEE_LABEL_KEY[a])}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>,
          )}
          {field(
            t("taskEditor.field.model"),
            <ModelCombobox
              assignee={draft.assignee}
              value={draft.model}
              onChange={handleModelChange}
              // The form only exists while the window is showing a task, so
              // the opencode catalog fetch is already gated by that.
              active
              // A "me" (human) task launches no AI agent, so a model is
              // meaningless — disable the field.
              disabled={draft.assignee === "me"}
              placeholder={
                draft.assignee === "me"
                  ? t("taskEditor.field.modelPlaceholderMe")
                  : t("taskEditor.field.modelPlaceholderAgent")
              }
            />,
          )}
          {field(
            t("taskEditor.field.confirm"),
            // The wrapper stays hoverable even when the switch inside is
            // disabled, so `Hint` needs no `disabled` of its own here.
            <Hint label={t("taskEditor.field.confirmHint")}>
              <div
                className="flex h-8 items-center gap-2 rounded-md border px-2.5"
                data-disabled={draft.assignee === "me" || undefined}
              >
                <Switch
                  checked={draft.confirm}
                  onCheckedChange={(v) => update({ confirm: v })}
                  disabled={draft.assignee === "me"}
                />
                <span className="w-7 text-[11px] text-muted-foreground">
                  {draft.confirm ? t("taskEditor.toggle.on") : t("taskEditor.toggle.off")}
                </span>
              </div>
            </Hint>,
          )}
          {field(
            t("taskEditor.field.worktree"),
            <Hint label={t("taskEditor.field.worktreeHint")}>
              <div
                className="flex h-8 items-center gap-2 rounded-md border px-2.5"
                data-disabled={draft.assignee === "me" || undefined}
              >
                <Switch
                  checked={draft.worktree}
                  onCheckedChange={(v) => update({ worktree: v })}
                  disabled={draft.assignee === "me"}
                />
                <span className="w-7 text-[11px] text-muted-foreground">
                  {draft.worktree ? t("taskEditor.toggle.on") : t("taskEditor.toggle.off")}
                </span>
              </div>
            </Hint>,
          )}
        </div>
        {/* A backlog item belongs to a project, so the picker only appears
            once one is chosen. Creating one hides behind a + button in the
            Backlog label row (B-025 rework) — a permanent input cost a full
            row for a rare action. The committed
            value is a bare `B-NNN` on purpose — a decorated label has to be
            un-decorated on the way back out, and a slip there rewrites the
            link (same lesson as T-0219). `optionDetails` keeps that intact
            while still drawing each item's title and status in the list, and
            letting the search match them: an id-only list can only be used by
            someone who already knows the ids (T-0273). The selected item's
            title stays under the field, where the narrow half-width trigger
            cannot truncate it. Subtitle lines always render (nbsp fallback) so
            the two columns keep equal height. */}
        {!project ? (
          <div className="space-y-1.5">
            <div className="flex h-5 items-center">
              <label className="text-xs font-medium text-muted-foreground">
                {t("taskEditor.field.project")}
              </label>
            </div>
            <Combobox
              value={draft.project}
              onChange={handleProjectChange}
              options={projectOptions}
              optionDetails={projectDetails}
              noneLabel={t("taskEditor.project.none")}
              placeholder={t("taskEditor.project.placeholder")}
              emptyText={t("taskEditor.project.empty")}
            />
            {projectUnregistered ? (
              <p className="truncate text-[11px] text-destructive">
                {t("taskEditor.project.unregistered", { project: draft.project })}
              </p>
            ) : (
              <p className="truncate text-[11px] text-muted-foreground">
                {" "}
              </p>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5">
              <div className="flex h-5 items-center">
                <label className="text-xs font-medium text-muted-foreground">
                  {t("taskEditor.field.project")}
                </label>
              </div>
              <Combobox
                value={draft.project}
                onChange={handleProjectChange}
                options={projectOptions}
                optionDetails={projectDetails}
                noneLabel={t("taskEditor.project.none")}
                placeholder={t("taskEditor.project.placeholder")}
                emptyText={t("taskEditor.project.empty")}
              />
              {projectUnregistered ? (
                <p className="truncate text-[11px] text-destructive">
                  {t("taskEditor.project.unregistered", { project: draft.project })}
                </p>
              ) : (
                <p className="truncate text-[11px] text-muted-foreground">
                  {selectedProjectFolder || " "}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <div className="flex h-5 items-center justify-between gap-2">
                <label className="text-xs font-medium text-muted-foreground">
                  {t("taskEditor.field.backlogItem")}
                </label>
                <Hint label={t("taskEditor.backlog.createHint")}>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-5"
                    aria-label={t("taskEditor.backlog.createAria")}
                    onClick={() => setShowNewItem((v) => !v)}
                  >
                    <Plus className="size-3.5" />
                  </Button>
                </Hint>
              </div>
              <Combobox
                value={draft.backlog}
                onChange={(v) => update({ backlog: v })}
                options={backlogOptions}
                optionDetails={backlogDetails}
                noneLabel={t("taskEditor.backlog.none")}
                placeholder={t("taskEditor.backlog.placeholder")}
                loading={backlogLoading}
                emptyText={t("taskEditor.backlog.empty", { project })}
              />
              {backlogUnknown ? (
                <p className="truncate text-[11px] text-destructive">
                  {t("taskEditor.backlog.unknown", { backlog: draft.backlog, project })}
                </p>
              ) : (
                <p className="truncate text-[11px] text-muted-foreground">
                  {selectedBacklog
                    ? `${selectedBacklog.title}${selectedBacklog.status ? ` · ${selectedBacklog.status}` : ""}`
                    : " "}
                </p>
              )}
              {showNewItem && (
                <div className="flex gap-2">
                  <Input
                    autoFocus
                    value={newItemTitle}
                    onChange={(e) => setNewItemTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        void handleCreateBacklogItem();
                      }
                    }}
                    placeholder={t("taskEditor.backlog.newItemPlaceholder")}
                    disabled={creatingItem}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => void handleCreateBacklogItem()}
                    disabled={creatingItem || newItemTitle.trim().length === 0}
                  >
                    {t("common.create")}
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
        {/* Optional frontmatter (due, tags, blocked) sits below Project /
            Backlog as a collapsed section, apart from the markdown body tabs
            below. Collapsed by default so the Description pane keeps its
            height; auto-opened while anything in it is set, with a dot on
            the trigger while set values hide behind a closed section. */}
        <div className="rounded-md border">
          <button
            type="button"
            onClick={() => setOptionalOpen((v) => !v)}
            aria-expanded={optionalOpen}
            className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs font-medium text-muted-foreground"
          >
            <ChevronDown
              className={cn("size-3.5 transition-transform", !optionalOpen && "-rotate-90")}
            />
            {t("taskEditor.optional.label")}
            {hasOptionalDetails && (
              <span
                className="size-1.5 rounded-full bg-amber-400"
                aria-label={t("taskEditor.optional.setAria")}
              />
            )}
          </button>
          {optionalOpen && (
            <div className="space-y-2 px-3 pb-2.5">
              <div className="grid grid-cols-2 gap-2">
                {field(
                  t("taskEditor.field.scheduled"),
                  <DateTimePicker
                    value={parseLocalDateTime(draft.scheduled)}
                    onChange={(v) =>
                      update({ scheduled: v === null ? "" : formatLocalDateTime(v) })
                    }
                    placeholder={t("taskEditor.field.scheduledPlaceholder")}
                  />,
                )}
                {field(
                  t("taskEditor.field.duration"),
                  <div className="flex items-center gap-1">
                    <Input
                      type="number"
                      min={0}
                      step={15}
                      value={draft.duration}
                      onChange={(e) => update({ duration: e.target.value })}
                      className="h-8 w-16 text-xs"
                      placeholder="min"
                    />
                    {(["30", "60", "90", "120"] as const).map((m) => (
                      <Button
                        key={m}
                        type="button"
                        variant={draft.duration === m ? "default" : "outline"}
                        size="sm"
                        className="h-8 px-1.5 text-[11px]"
                        onClick={() => update({ duration: draft.duration === m ? "" : m })}
                      >
                        {m}m
                      </Button>
                    ))}
                  </div>,
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {field(
                  t("taskEditor.field.due"),
                  <DatePicker
                    value={draft.due}
                    onChange={(v) => update({ due: v })}
                  />,
                )}
                {field(
                  t("taskEditor.field.tags"),
                  <Input
                    value={draft.tags}
                    onChange={(e) => update({ tags: e.target.value })}
                    className="h-8 text-xs"
                    placeholder={t("taskEditor.field.tagsPlaceholder")}
                  />,
                )}
              </div>
              {field(
                t("taskEditor.field.dependsOn"),
                <TaskDependsOnField
                  taskId={mode === "edit" && task ? task.id : ""}
                  value={draft.dependsOn
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean)}
                  tasks={allTasks}
                  onChange={(next) => update({ dependsOn: next.join(", ") })}
                />,
              )}
              {/* Blocked stays full-width: Worktree moved up to the launch
                  row (B-025 rework), so no second card shares this line. */}
              {toggle(
                t("taskEditor.field.blocked"),
                t("taskEditor.field.blockedDescription"),
                draft.blocked,
                (v) =>
                  // Turning it on stamps today so the wait is measured from the
                  // moment it was noticed; turning it off clears the details so
                  // no stale note survives into the next block.
                  update(
                    v
                      ? {
                          blocked: true,
                          blockedSince: draft.blockedSince || todayString(),
                        }
                      : { blocked: false, blockedNote: "", blockedSince: "" },
                  ),
                false,
              )}
              {draft.blocked && (
                <div className="grid grid-cols-2 gap-2">
                  {field(
                    t("taskEditor.field.waitingOn"),
                    <Input
                      value={draft.blockedNote}
                      onChange={(e) => update({ blockedNote: e.target.value })}
                      className="h-8 text-xs"
                      placeholder={t("task.blockedDialog.placeholder")}
                    />,
                  )}
                  {field(
                    t("taskEditor.field.blockedSince"),
                    <DatePicker
                      value={draft.blockedSince}
                      onChange={(v) => update({ blockedSince: v })}
                    />,
                  )}
                </div>
              )}
            </div>
          )}
        </div>
        </div>
        {/* Description, Plan and Results share the fixed lower zone: the body
            tabs stay markdown-only, while Due/Tags/Blocked live in the
            collapsible Optional section above, so the main view is Title, the
            five launch fields, and Project/Backlog. Only Description is
            editable: Plan is the approval record and Results the agent's
            report, both written outside the app (see task-body.ts). */}
        <div className="flex min-h-0 flex-1 flex-col px-4 pb-3 pt-1">
          <Tabs
            value={pane}
            onValueChange={(v) => setPane(v as PaneTab)}
            className={cn("gap-1.5", paneShellClass)}
          >
            <TabsList>
              <TabsTrigger value="description">Description</TabsTrigger>
              {mode === "edit" && (
                <>
                  {/* Disabled rather than hidden when empty: the tabs are also
                      how the user learns these sections exist at all. */}
                  <TabsTrigger value="plan" disabled={!hasPlan}>
                    {hasPlan ? "Plan" : "Plan (none)"}
                  </TabsTrigger>
                  <TabsTrigger value="results" disabled={!hasResults}>
                    {hasResults ? "Results" : "Results (none)"}
                  </TabsTrigger>
                </>
              )}
            </TabsList>
            <TabsContent value="description" className="flex min-h-0 flex-1 flex-col">
              {descriptionPane}
            </TabsContent>
            {mode === "edit" && (
              <>
                <TabsContent value="plan" className={readerClass}>
                  <Markdown>{plan}</Markdown>
                </TabsContent>
                <TabsContent value="results" className={readerClass}>
                  <Markdown>{results}</Markdown>
                </TabsContent>
              </>
            )}
          </Tabs>
        </div>
      </div>

      {(problem || mode === "create") && (
        <div className="shrink-0 border-t px-4 py-3">
          {problem && <p className="pb-2 text-[10px] text-destructive/80">{problem}</p>}
          {mode === "create" && (
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                disabled={!draft.title.trim() || creating}
                onClick={() => void handleCreateAndOpen()}
              >
                <Gem className="size-3.5" /> {t("taskEditor.footer.createAndOpen")}
              </Button>
              <Button
                disabled={!draft.title.trim() || creating}
                onClick={() => {
                  clearCreateDraft();
                  void onCreate?.(draft);
                  onClose();
                }}
              >
                {t("common.create")}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
