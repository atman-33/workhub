import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from "@modelcontextprotocol/ext-apps";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { z } from "zod";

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

type BoardPayload = {
  vault: string;
  today: string;
  tasks: Task[];
  projects: string[];
  prefs: Prefs;
  error?: string;
  initialProject?: string;
  initialQuery?: string;
};

const ALL = "__all__";
const NONE = "__none__";
const REFRESH_MS = 15000;

const SECTIONS = [
  { status: "doing", label: "Doing", color: "#3b82f6" },
  { status: "review", label: "Review", color: "#a855f7" },
  { status: "todo", label: "ToDo", color: "#8b8f98" },
  { status: "inbox", label: "Inbox", color: "#a1a1aa" },
  { status: "done", label: "Done (Today)", color: "#22c55e" },
] as const;

const ToggleAuxPaneResponseSchema = z
  .object({ isError: z.boolean().optional() })
  .passthrough();

function daysSince(dateStr: string, todayStr: string): number | undefined {
  if (!dateStr || !todayStr) return undefined;
  const a = Date.parse(`${dateStr}T00:00:00Z`);
  const b = Date.parse(`${todayStr}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return undefined;
  return Math.max(0, Math.floor((b - a) / 86400000));
}

function toFileUri(filePath: string): string {
  const normalized = filePath.replace(/\\/g, "/");
  return /^[A-Za-z]:/.test(normalized) ? `file:///${normalized}` : `file://${normalized}`;
}

export const TaskBoardApp = () => {
  const appRef = useRef<App | null>(null);
  const [payload, setPayload] = useState<BoardPayload | null>(null);
  const [projectFilter, setProjectFilter] = useState<string>(ALL);
  const [showInbox, setShowInbox] = useState<boolean>(false);
  const [query, setQuery] = useState<string>("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string>("");
  const [canMessage, setCanMessage] = useState<boolean>(false);
  const [canUpdateContext, setCanUpdateContext] = useState<boolean>(false);

  const applyPayload = useCallback((data: BoardPayload, isInitial = false) => {
    setPayload(data);
    if (isInitial) {
      setProjectFilter(data.initialProject || data.prefs?.projectFilter || ALL);
      setShowInbox(Boolean(data.prefs?.showInbox));
      if (data.initialQuery) setQuery(data.initialQuery);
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
      setStatusMsg(`Refresh failed: ${String(err)}`);
    }
  }, [applyPayload]);

  useEffect(() => {
    const app = new App({ name: "Workhub Tasks", version: "0.1.0" }, {});
    appRef.current = app;

    app.ontoolinput = ({ arguments: args }) => {
      if (typeof args?.project === "string") setProjectFilter(args.project);
      if (typeof args?.query === "string") setQuery(args.query);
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
        setCanMessage(Boolean(caps?.message));
        setCanUpdateContext(Boolean(caps?.updateModelContext));
        void refresh();
      })
      .catch((err) => {
        if (mounted) setStatusMsg(`Connect failed: ${String(err)}`);
      });

    const timer = window.setInterval(() => {
      void refresh();
    }, REFRESH_MS);

    return () => {
      mounted = false;
      window.clearInterval(timer);
    };
  }, [applyPayload, refresh]);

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
    void savePrefs(value, showInbox);
  };

  const handleToggleInbox = () => {
    const next = !showInbox;
    setShowInbox(next);
    void savePrefs(projectFilter, next);
  };

  const handleOpenFile = async (filePath: string) => {
    const app = appRef.current;
    if (!app) return;
    try {
      const res = await app.request(
        {
          method: "com.google.antigravity/toggle-aux-pane",
          params: { tabType: "fileView", uri: toFileUri(filePath) },
        } as unknown as Parameters<App["request"]>[0],
        ToggleAuxPaneResponseSchema,
      );
      if (!res?.isError) return;
    } catch {
      // Fall back to Obsidian when host does not support toggle-aux-pane (e.g. global view).
    }
    await handleOpenObsidian(filePath);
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
      setStatusMsg(`Obsidian failed: ${String(err)}`);
    }
  };

  const handleAction = async (task: Task, action: string) => {
    if (!action) return;
    const app = appRef.current;
    if (!app) return;
    setBusyId(task.id);
    setStatusMsg("");
    try {
      const res = await app.callServerTool({
        name: "app_update_task",
        arguments: { id: task.id, action },
      });
      if (res?.isError) {
        const txt = res.content?.find((c) => c.type === "text");
        setStatusMsg(txt && "text" in txt ? txt.text : "Update failed");
      } else if (res?.structuredContent) {
        applyPayload(res.structuredContent as BoardPayload, false);
        setStatusMsg(`Updated ${task.id} → ${action}`);
      }
    } catch (err) {
      setStatusMsg(String(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleStartInChat = async (task: Task) => {
    const app = appRef.current;
    if (!app || !canMessage) return;
    try {
      await app.sendMessage({
        role: "user",
        content: [{ type: "text", text: `Start task ${task.id} (${task.title}) using task-start.` }],
      });
      setStatusMsg(`Sent ${task.id} to chat`);
    } catch (err) {
      setStatusMsg(`Send failed: ${String(err)}`);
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
      setStatusMsg(`Attached ${task.id} to next message`);
    } catch (err) {
      setStatusMsg(`Attach failed: ${String(err)}`);
    }
  };

  const filteredTasks = useMemo(() => {
    const list = payload?.tasks ?? [];
    const q = query.trim().toLowerCase();
    return list.filter((t) => {
      if (projectFilter === NONE && t.project) return false;
      if (projectFilter !== ALL && projectFilter !== NONE && t.project !== projectFilter) {
        return false;
      }
      if (q) {
        const hay = `${t.id} ${t.title} ${t.project} ${t.backlog}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [payload?.tasks, projectFilter, query]);

  const grouped = useMemo(() => {
    const today = payload?.today ?? "";
    const map = new Map<string, Task[]>();
    for (const s of SECTIONS) map.set(s.status, []);
    for (const t of filteredTasks) {
      if (t.status === "done") {
        if (t.completed === today) map.get("done")?.push(t);
        continue;
      }
      map.get(t.status)?.push(t);
    }
    return map;
  }, [filteredTasks, payload?.today]);

  const inboxCount = grouped.get("inbox")?.length ?? 0;

  return (
    <div className="app-shell">
      <div className="toolbar">
        <select
          aria-label="Project filter"
          value={projectFilter}
          onChange={(e) => handleProjectChange(e.target.value)}
        >
          <option value={ALL}>All projects</option>
          <option value={NONE}>No project</option>
          {(payload?.projects ?? []).map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>

        <input
          type="search"
          placeholder="Filter tasks..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        <button
          type="button"
          className="btn"
          onClick={handleToggleInbox}
          title="Toggle Inbox section"
        >
          {showInbox ? `▾ Inbox (${inboxCount})` : `▸ Inbox (${inboxCount})`}
        </button>

        <button type="button" className="btn" onClick={() => void refresh()} title="Refresh tasks">
          ↻
        </button>
      </div>

      {payload?.error && <div className="banner-error">{payload.error}</div>}

      <div className="board">
        {SECTIONS.map((sec) => {
          if (sec.status === "inbox" && !showInbox) return null;
          const items = grouped.get(sec.status) ?? [];
          return (
            <section key={sec.status} className="section">
              <div className="section-header">
                <span className="section-title">
                  <span className="dot" style={{ background: sec.color }} />
                  {sec.label} ({items.length})
                </span>
              </div>
              {items.length === 0 ? (
                <div className="empty-hint">No tasks</div>
              ) : (
                <div className="task-list">
                  {items.map((t) => {
                    const blockedDays = t.blocked
                      ? daysSince(t.blockedSince, payload?.today ?? "")
                      : undefined;
                    const isWaiting = t.waitingOn.length > 0;
                    const isBusy = busyId === t.id;
                    return (
                      <div key={t.id} className="task-row">
                        <button
                          type="button"
                          className="task-id"
                          onClick={() => void handleOpenFile(t.file)}
                          title="Open task note"
                        >
                          {t.id}
                        </button>

                        <div className="task-main">
                          <div className="task-title-line">
                            <span className="task-title" title={t.title}>
                              {t.title}
                            </span>
                          </div>
                          <div className="task-meta">
                            {t.project && <span className="badge badge-proj">{t.project}</span>}
                            {t.blocked && (
                              <span className="badge badge-blocked">
                                blocked{blockedDays !== undefined ? ` ${blockedDays}d` : ""}
                                {t.blockedNote ? `: ${t.blockedNote}` : ""}
                              </span>
                            )}
                            {isWaiting && (
                              <span className="badge badge-wait">
                                wait: {t.waitingOn[0]}
                                {t.waitingOn.length > 1 ? `+${t.waitingOn.length - 1}` : ""}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="task-actions">
                          {t.backlogFile && (
                            <button
                              type="button"
                              className="btn btn-icon"
                              onClick={() => void handleOpenFile(t.backlogFile!)}
                              title={`Open backlog ${t.backlog}`}
                            >
                              ▤
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-icon"
                            onClick={() => void handleOpenObsidian(t.file)}
                            title="Open in Obsidian"
                          >
                            Obs
                          </button>
                          {canMessage && t.status !== "done" && (
                            <button
                              type="button"
                              className="btn btn-icon"
                              onClick={() => void handleStartInChat(t)}
                              title="Start task in chat"
                            >
                              ▶
                            </button>
                          )}
                          {canUpdateContext && (
                            <button
                              type="button"
                              className="btn btn-icon"
                              onClick={() => void handleAttachContext(t)}
                              title="Attach task to next message"
                            >
                              📎
                            </button>
                          )}
                          <select
                            aria-label={`Change status for ${t.id}`}
                            className="status-select"
                            value=""
                            disabled={isBusy}
                            onChange={(e) => {
                              const act = e.target.value;
                              e.target.value = "";
                              void handleAction(t, act);
                            }}
                          >
                            <option value="" disabled>
                              {isBusy ? "..." : "⋯"}
                            </option>
                            {t.status !== "doing" && !isWaiting && (
                              <option value="doing">Doing</option>
                            )}
                            {t.status !== "review" && <option value="review">Review</option>}
                            {t.status !== "todo" && <option value="todo">ToDo</option>}
                            {t.status !== "done" && <option value="done">Done</option>}
                            {t.status !== "inbox" && <option value="inbox">Inbox</option>}
                            {t.status !== "inbox" &&
                              (t.blocked ? (
                                <option value="unblock">Clear blocked</option>
                              ) : (
                                <option value="block">Mark blocked</option>
                              ))}
                            <option value="archive">Archive</option>
                          </select>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>

      <div className="footer-bar">
        <span>{statusMsg || (payload?.vault ? `Vault: ${payload.vault}` : "Loading...")}</span>
        <span>Auto-refresh 15s</span>
      </div>
    </div>
  );
};
