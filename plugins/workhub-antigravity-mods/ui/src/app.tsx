import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from "@modelcontextprotocol/ext-apps";
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";

type Task = {
  id: string;
  title: string;
  status: string;
  priority: string;
  blocked: boolean;
  blockedNote: string;
  blockedSince: string;
  order?: number;
  dependsOn: string[];
  waitingOn: string[];
  completed: string;
  project: string;
  backlog: string;
  file: string;
  backlogFile?: string;
};

type Prefs = {
  projectFilter: string;
  showInbox: boolean;
};

type ChangedFile = {
  relPath: string;
  absPath: string;
  status: string;
};

type SessionStatus = {
  folderName: string;
  parentDir: string;
  branch: string;
  files: ChangedFile[];
  context: { tokens: number; limit: number; percent: number } | null;
};

type BoardPayload = {
  vault: string;
  today: string;
  tasks: Task[];
  projects: string[];
  prefs: Prefs;
  sessionStatus?: SessionStatus;
  error?: string;
  initialProject?: string;
};

const ALL = "__all__";
const NONE = "__none__";
const REFRESH_MS = 15000;

const SECTIONS = [
  { status: "doing", label: "Doing", color: "#3b82f6" },
  { status: "review", label: "Review", color: "#a855f7" },
  { status: "todo", label: "ToDo", color: "#8b8f98" },
  { status: "inbox", label: "Inbox", color: "#a1a1aa" },
  { status: "done", label: "Done", color: "#22c55e" },
] as const;

type IconName =
  | "doing"
  | "review"
  | "todo"
  | "done"
  | "inbox"
  | "backlog"
  | "ban"
  | "hourglass"
  | "chevronDown"
  | "more"
  | "paperclip"
  | "refresh"
  | "folder"
  | "branch"
  | "file";

const Icon = ({
  name,
  size = 15,
  color = "currentColor",
}: {
  name: IconName;
  size?: number;
  color?: string;
}) => {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: color,
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };

  switch (name) {
    case "doing":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 3a9 9 0 0 1 0 18z" fill={color} />
        </svg>
      );
    case "review":
      return (
        <svg {...common}>
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case "todo":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
        </svg>
      );
    case "done":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="m8 12 3 3 5-6" />
        </svg>
      );
    case "inbox":
      return (
        <svg {...common}>
          <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
          <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
        </svg>
      );
    case "backlog":
      return (
        <svg {...common}>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M7 9h10" />
          <path d="M7 13h10" />
          <path d="M7 17h6" />
        </svg>
      );
    case "ban":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="10" />
          <path d="m4.9 4.9 14.2 14.2" />
        </svg>
      );
    case "hourglass":
      return (
        <svg {...common}>
          <path d="M5 22h14" />
          <path d="M5 2h14" />
          <path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22" />
          <path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2" />
        </svg>
      );
    case "chevronDown":
      return (
        <svg {...common}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      );
    case "more":
      return (
        <svg {...common}>
          <circle cx="6" cy="12" r="1" fill={color} />
          <circle cx="12" cy="12" r="1" fill={color} />
          <circle cx="18" cy="12" r="1" fill={color} />
        </svg>
      );
    case "paperclip":
      return (
        <svg {...common}>
          <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
        </svg>
      );
    case "refresh":
      return (
        <svg {...common}>
          <path d="M21 12a9 9 0 1 1-2.64-6.36" />
          <path d="M21 3v6h-6" />
        </svg>
      );
    case "folder":
      return (
        <svg {...common}>
          <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />
        </svg>
      );
    case "branch":
      return (
        <svg {...common}>
          <line x1="6" x2="6" y1="3" y2="15" />
          <circle cx="18" cy="6" r="3" />
          <circle cx="6" cy="18" r="3" />
          <path d="M18 9a9 9 0 0 1-9 9" />
        </svg>
      );
    case "file":
      return (
        <svg {...common}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M14 2v6h6" />
          <path d="M8 13h8" />
          <path d="M8 17h5" />
        </svg>
      );
  }
};

function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}k`;
  return String(n);
}

function daysSince(dateStr: string, todayStr: string): number | undefined {
  if (!dateStr || !todayStr) return undefined;
  const a = Date.parse(`${dateStr}T00:00:00Z`);
  const b = Date.parse(`${todayStr}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return undefined;
  return Math.max(0, Math.floor((b - a) / 86400000));
}

const Tooltip = ({ label, children }: { label: string; children: ReactNode }) => {
  const ref = useRef<HTMLSpanElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const [pos, setPos] = useState<{ left: number; top: number; below: boolean } | null>(null);

  const hide = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setPos(null);
  }, []);

  const show = useCallback(() => {
    if (!label) return;
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const below = rect.top < 52;
      const center = rect.left + rect.width / 2;
      const clampedLeft = Math.min(Math.max(center, 110), window.innerWidth - 110);
      const top = below ? rect.bottom + 6 : rect.top - 6;
      setPos({ left: clampedLeft, top, below });
    }, 240);
  }, [label]);

  useEffect(() => hide, [hide]);

  return (
    <span
      ref={ref}
      className="tooltip-trigger"
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
      onClick={hide}
    >
      {children}
      {pos && (
        <span
          className={`tooltip-bubble ${pos.below ? "tooltip-bubble-below" : ""}`}
          style={{ left: pos.left, top: pos.top }}
          role="tooltip"
        >
          {label}
        </span>
      )}
    </span>
  );
};

export const TaskBoardApp = () => {
  const appRef = useRef<App | null>(null);
  const [payload, setPayload] = useState<BoardPayload | null>(null);
  const [projectFilter, setProjectFilter] = useState<string>(ALL);
  const [showInbox, setShowInbox] = useState<boolean>(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string>("");
  const [canUpdateContext, setCanUpdateContext] = useState<boolean>(false);

  const [projectMenuOpen, setProjectMenuOpen] = useState<boolean>(false);
  const [filesMenuOpen, setFilesMenuOpen] = useState<boolean>(false);
  const [openRowMenu, setOpenRowMenu] = useState<{ id: string; openUp: boolean } | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (!projectMenuOpen && !filesMenuOpen && !openRowMenu) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("[data-menu-root]")) return;
      setProjectMenuOpen(false);
      setFilesMenuOpen(false);
      setOpenRowMenu(null);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setProjectMenuOpen(false);
        setFilesMenuOpen(false);
        setOpenRowMenu(null);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [projectMenuOpen, filesMenuOpen, openRowMenu]);

  const applyPayload = useCallback((data: BoardPayload, isInitial = false) => {
    setPayload(data);
    if (isInitial) {
      setProjectFilter(data.initialProject || data.prefs?.projectFilter || ALL);
      setShowInbox(Boolean(data.prefs?.showInbox));
    }
  }, []);

  const refresh = useCallback(async () => {
    const app = appRef.current;
    if (!app) return;
    try {
      const res = await app.callServerTool({ name: "app_get_tasks", arguments: {} });
      if (res?.structuredContent) {
        applyPayload(res.structuredContent as BoardPayload, false);
      }
    } catch (err) {
      showToast(`Refresh failed: ${String(err)}`);
    }
  }, [applyPayload, showToast]);

  useEffect(() => {
    const app = new App({ name: "Workhub Tasks", version: "0.1.0" }, {});
    appRef.current = app;

    app.ontoolinput = ({ arguments: args }) => {
      if (typeof args?.project === "string") setProjectFilter(args.project);
    };

    app.ontoolresult = (result) => {
      if (result?.structuredContent) {
        applyPayload(result.structuredContent as BoardPayload, true);
      }
    };

    app.onhostcontextchanged = (ctx) => {
      if (ctx.theme) applyDocumentTheme(ctx.theme);
      if (ctx.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
    };

    let mounted = true;
    app
      .connect()
      .then(() => {
        if (!mounted) return;
        const ctx = app.getHostContext();
        if (ctx?.theme) applyDocumentTheme(ctx.theme);
        if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);

        const caps = app.getHostCapabilities();
        setCanUpdateContext(Boolean(caps?.updateModelContext));
        void refresh();
      })
      .catch((err) => {
        if (mounted) showToast(`Connect failed: ${String(err)}`);
      });

    const timer = window.setInterval(() => {
      void refresh();
    }, REFRESH_MS);

    return () => {
      mounted = false;
      window.clearInterval(timer);
    };
  }, [applyPayload, refresh, showToast]);

  const savePrefs = useCallback(async (nextFilter: string, nextInbox: boolean) => {
    const app = appRef.current;
    if (!app) return;
    try {
      await app.callServerTool({
        name: "app_save_prefs",
        arguments: { projectFilter: nextFilter, showInbox: nextInbox },
      });
    } catch {
      // ignore pref save error
    }
  }, []);

  const handleProjectChange = (value: string) => {
    setProjectFilter(value);
    setProjectMenuOpen(false);
    void savePrefs(value, showInbox);
  };

  const handleToggleInbox = () => {
    const next = !showInbox;
    setShowInbox(next);
    void savePrefs(projectFilter, next);
  };

  const handleOpenObsidian = async (filePath: string) => {
    const app = appRef.current;
    if (!app) return;
    try {
      await app.callServerTool({
        name: "app_open_obsidian",
        arguments: { path: filePath },
      });
    } catch (err) {
      showToast(`Could not open Obsidian: ${String(err)}`);
    }
  };

  const handleAction = async (task: Task, action: string) => {
    setOpenRowMenu(null);
    const app = appRef.current;
    if (!app) return;
    setBusyId(task.id);
    try {
      const res = await app.callServerTool({
        name: "app_update_task",
        arguments: { id: task.id, action },
      });
      if (res?.isError) {
        const txt = res.content?.find((c) => c.type === "text");
        showToast(txt && "text" in txt ? txt.text : "Update failed");
      } else if (res?.structuredContent) {
        applyPayload(res.structuredContent as BoardPayload, false);
        showToast(`${task.id} → ${action}`);
      }
    } catch (err) {
      showToast(String(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleAttachContext = async (task: Task) => {
    const app = appRef.current;
    if (!app || !canUpdateContext) return;
    try {
      await app.updateModelContext({
        content: [
          {
            type: "text",
            text: `Referenced task ${task.id}: ${task.title}\nStatus: ${task.status}\nProject: ${task.project || "none"}\nFile: ${task.file}`,
            _meta: { "com.google.antigravity/ui": { label: `${task.id} ${task.title}` } },
          },
        ],
      });
      showToast(`Attached ${task.id}`);
    } catch (err) {
      showToast(`Attach failed: ${String(err)}`);
    }
  };

  const today = payload?.today ?? "";

  const activeCountsByProject = useMemo(() => {
    const counts = new Map<string, number>();
    let total = 0;
    let noProject = 0;
    for (const t of payload?.tasks ?? []) {
      const isVisible =
        t.status === "doing" ||
        t.status === "review" ||
        t.status === "todo" ||
        (t.status === "done" && t.completed.startsWith(today));
      if (!isVisible) continue;
      total++;
      if (!t.project) {
        noProject++;
      } else {
        counts.set(t.project, (counts.get(t.project) ?? 0) + 1);
      }
    }
    return { counts, total, noProject };
  }, [payload?.tasks, today]);

  const filteredTasks = useMemo(() => {
    return (payload?.tasks ?? []).filter((t) => {
      if (projectFilter === NONE && t.project) return false;
      if (projectFilter !== ALL && projectFilter !== NONE && t.project !== projectFilter) {
        return false;
      }
      return true;
    });
  }, [payload?.tasks, projectFilter]);

  const grouped = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const s of SECTIONS) map.set(s.status, []);
    for (const t of filteredTasks) {
      if (t.status === "done") {
        if (t.completed.startsWith(today)) map.get("done")?.push(t);
        continue;
      }
      map.get(t.status)?.push(t);
    }
    map.get("done")?.sort((a, b) => a.id.localeCompare(b.id));
    return map;
  }, [filteredTasks, today]);

  const doneCount = grouped.get("done")?.length ?? 0;
  const activeTotal =
    (grouped.get("doing")?.length ?? 0) +
    (grouped.get("review")?.length ?? 0) +
    (grouped.get("todo")?.length ?? 0) +
    doneCount;
  const inboxCount = grouped.get("inbox")?.length ?? 0;

  const projectButtonLabel =
    projectFilter === ALL
      ? `All (${activeCountsByProject.total})`
      : projectFilter === NONE
        ? `No project (${activeCountsByProject.noProject})`
        : `${projectFilter} (${activeCountsByProject.counts.get(projectFilter) ?? 0})`;

  const toggleRowMenu = (taskId: string, buttonEl: HTMLButtonElement) => {
    if (openRowMenu?.id === taskId) {
      setOpenRowMenu(null);
      return;
    }
    setProjectMenuOpen(false);
    setFilesMenuOpen(false);
    const rect = buttonEl.getBoundingClientRect();
    const openUp = window.innerHeight - rect.bottom < 230;
    setOpenRowMenu({ id: taskId, openUp });
  };

  const st = payload?.sessionStatus;
  const ctx = st?.context;
  const ctxColor =
    !ctx ? "#8b8f98" : ctx.percent >= 80 ? "#ef4444" : ctx.percent >= 60 ? "#eab308" : "#22c55e";

  return (
    <div className="app-shell">
      {st && (
        <div className="status-bar">
          {ctx && (
            <Tooltip
              label={`Estimated from latest transcript (~${ctx.tokens.toLocaleString()} / 1M tokens, reference only)`}
            >
              <span className="status-item">
                <span className="ctx-track">
                  <span
                    className="ctx-fill"
                    style={{ width: `${ctx.percent}%`, background: ctxColor }}
                  />
                </span>
                <span className="ctx-pct">~{ctx.percent}%</span>
                <span className="ctx-tokens">
                  {formatTokens(ctx.tokens)} / {formatTokens(ctx.limit)}
                </span>
              </span>
            </Tooltip>
          )}

          {st.folderName && (
            <Tooltip label={`${st.parentDir ? `${st.parentDir}/` : ""}${st.folderName}`}>
              <span className="status-item">
                <Icon name="folder" size={13} color="#a1a1aa" />
                <span className="status-folder">{st.folderName}</span>
                {st.parentDir && (
                  <span className="status-muted status-parent">· {st.parentDir}</span>
                )}
              </span>
            </Tooltip>
          )}

          {st.branch && (
            <span className="status-item status-muted">
              <Icon name="branch" size={13} color="#a1a1aa" />
              <span>{st.branch}</span>
            </span>
          )}

          {st.files.length > 0 && (
            <div className="menu-anchor status-bar-right" data-menu-root>
              <button
                type="button"
                className="files-btn"
                onClick={() => {
                  setProjectMenuOpen(false);
                  setOpenRowMenu(null);
                  setFilesMenuOpen((v) => !v);
                }}
              >
                <Icon name="file" size={12} />
                <span>Files ({st.files.length})</span>
                <Icon name="chevronDown" size={11} />
              </button>

              {filesMenuOpen && (
                <div className="menu-popover files-menu">
                  {st.files.map((f) => (
                    <button
                      key={f.relPath}
                      type="button"
                      className="menu-item"
                      onClick={() => {
                        setFilesMenuOpen(false);
                        void handleOpenObsidian(f.absPath);
                      }}
                    >
                      <span className="file-path-label">{f.relPath}</span>
                      <span className="file-status-tag">{f.status}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <div className="header">
        <div className="header-row header-row-between">
          <div className="header-row">
            <span className="project-label">Project</span>
            <div className="menu-anchor" data-menu-root>
              <button
                type="button"
                className="pill-btn"
                onClick={() => {
                  setOpenRowMenu(null);
                  setProjectMenuOpen((v) => !v);
                }}
              >
                <span>{projectButtonLabel}</span>
                <Icon name="chevronDown" size={13} />
              </button>

              {projectMenuOpen && (
                <div className="menu-popover menu-popover-left">
                  <button
                    type="button"
                    className={`menu-item ${projectFilter === ALL ? "menu-item-active" : ""}`}
                    onClick={() => handleProjectChange(ALL)}
                  >
                    <span>All</span>
                    <span>({activeCountsByProject.total})</span>
                  </button>
                  {activeCountsByProject.noProject > 0 && (
                    <button
                      type="button"
                      className={`menu-item ${projectFilter === NONE ? "menu-item-active" : ""}`}
                      onClick={() => handleProjectChange(NONE)}
                    >
                      <span>No project</span>
                      <span>({activeCountsByProject.noProject})</span>
                    </button>
                  )}
                  <div className="menu-divider" />
                  {(payload?.projects ?? []).map((p) => (
                    <button
                      key={p}
                      type="button"
                      className={`menu-item ${projectFilter === p ? "menu-item-active" : ""}`}
                      onClick={() => handleProjectChange(p)}
                    >
                      <span>{p}</span>
                      <span>({activeCountsByProject.counts.get(p) ?? 0})</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <Tooltip label="Refresh tasks">
            <button
              type="button"
              className="icon-btn"
              onClick={() => void refresh()}
              aria-label="Refresh tasks"
            >
              <Icon name="refresh" size={14} />
            </button>
          </Tooltip>
        </div>

        <div className="header-row">
          <span className="summary-text">
            Done {doneCount} / {activeTotal}
          </span>
          <button type="button" className="inbox-toggle" onClick={handleToggleInbox}>
            <span>{showInbox ? "▾" : "▸"}</span>
            <span>Inbox ({inboxCount})</span>
          </button>
        </div>
      </div>

      {payload?.error && <div className="banner-error">{payload.error}</div>}

      <div className="board">
        {activeTotal === 0 && !showInbox && !payload?.error && (
          <div className="empty-board">No tasks in this view.</div>
        )}

        {SECTIONS.map((sec) => {
          if (sec.status === "inbox" && !showInbox) return null;
          const items = grouped.get(sec.status) ?? [];
          if (items.length === 0) return null;

          return (
            <section key={sec.status} className="section">
              <div className="section-header">
                <Icon name={sec.status} size={15} color={sec.color} />
                <span>
                  {sec.label} ({items.length})
                </span>
              </div>

              <div className="task-list">
                {items.map((t) => {
                  const isDone = t.status === "done";
                  const showBlocked = t.blocked && !isDone;
                  const blockedDays = showBlocked
                    ? daysSince(t.blockedSince, today)
                    : undefined;
                  const isWaiting = !isDone && t.waitingOn.length > 0;
                  const isBusy = busyId === t.id;
                  const isMenuOpen = openRowMenu?.id === t.id;

                  const displayTitle =
                    showBlocked && t.blockedNote ? `${t.title} — ${t.blockedNote}` : t.title;

                  const titleClass = isDone
                    ? "task-title task-title-done"
                    : showBlocked
                      ? "task-title task-title-blocked"
                      : isWaiting
                        ? "task-title task-title-waiting"
                        : "task-title";

                  return (
                    <div key={t.id} className="task-row">
                      <Tooltip label={`Open ${t.id} in Obsidian`}>
                        <button
                          type="button"
                          className={`task-id ${isDone ? "task-id-done" : ""}`}
                          onClick={() => void handleOpenObsidian(t.file)}
                        >
                          {t.id}
                        </button>
                      </Tooltip>

                      <div className="task-title-wrap">
                        {showBlocked && (
                          <span className="inline-flag inline-flag-blocked">
                            <Icon name="ban" size={13} color="currentColor" />
                            {blockedDays !== undefined ? `${blockedDays}d` : ""}
                          </span>
                        )}
                        {!showBlocked && isWaiting && (
                          <span className="inline-flag inline-flag-waiting">
                            <Icon name="hourglass" size={13} color="currentColor" />
                            <span>
                              {t.waitingOn[0]}
                              {t.waitingOn.length > 1 ? `+${t.waitingOn.length - 1}` : ""}
                            </span>
                          </span>
                        )}
                        <Tooltip label={displayTitle}>
                          <span className={titleClass}>{displayTitle}</span>
                        </Tooltip>
                      </div>

                      <div className="task-actions">
                        {t.backlogFile && (
                          <Tooltip label={`Open backlog ${t.backlog} in Obsidian`}>
                            <button
                              type="button"
                              className="icon-btn"
                              onClick={() => void handleOpenObsidian(t.backlogFile!)}
                              aria-label={`Open backlog ${t.backlog} in Obsidian`}
                            >
                              <Icon name="backlog" size={14} />
                            </button>
                          </Tooltip>
                        )}
                        {canUpdateContext && (
                          <Tooltip label="Attach task to next message">
                            <button
                              type="button"
                              className="icon-btn"
                              onClick={() => void handleAttachContext(t)}
                              aria-label="Attach task to next message"
                            >
                              <Icon name="paperclip" size={14} />
                            </button>
                          </Tooltip>
                        )}

                        <div className="menu-anchor" data-menu-root>
                          <button
                            type="button"
                            className="pill-btn pill-btn-sm"
                            aria-label={`Actions for ${t.id}`}
                            disabled={isBusy}
                            onClick={(e) => toggleRowMenu(t.id, e.currentTarget)}
                          >
                            <Icon name="more" size={14} />
                            <Icon name="chevronDown" size={12} />
                          </button>

                          {isMenuOpen && (
                            <div
                              className={`menu-popover ${
                                openRowMenu.openUp ? "menu-popover-up" : ""
                              }`}
                            >
                              {t.status !== "doing" && !isWaiting && (
                                <button
                                  type="button"
                                  className="menu-item"
                                  onClick={() => void handleAction(t, "doing")}
                                >
                                  Doing
                                </button>
                              )}
                              {t.status !== "review" && (
                                <button
                                  type="button"
                                  className="menu-item"
                                  onClick={() => void handleAction(t, "review")}
                                >
                                  Review
                                </button>
                              )}
                              {t.status !== "todo" && (
                                <button
                                  type="button"
                                  className="menu-item"
                                  onClick={() => void handleAction(t, "todo")}
                                >
                                  ToDo
                                </button>
                              )}
                              {t.status !== "done" && (
                                <button
                                  type="button"
                                  className="menu-item"
                                  onClick={() => void handleAction(t, "done")}
                                >
                                  Done
                                </button>
                              )}
                              {t.status !== "inbox" && (
                                <button
                                  type="button"
                                  className="menu-item"
                                  onClick={() => void handleAction(t, "inbox")}
                                >
                                  Inbox
                                </button>
                              )}
                              <div className="menu-divider" />
                              {t.status !== "inbox" &&
                                (t.blocked ? (
                                  <button
                                    type="button"
                                    className="menu-item"
                                    onClick={() => void handleAction(t, "unblock")}
                                  >
                                    Clear blocked
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    className="menu-item"
                                    onClick={() => void handleAction(t, "block")}
                                  >
                                    Mark blocked
                                  </button>
                                ))}
                              <button
                                type="button"
                                className="menu-item menu-item-danger"
                                onClick={() => void handleAction(t, "archive")}
                              >
                                Archive
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
};
