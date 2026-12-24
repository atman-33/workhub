import { ClipboardList } from "lucide-react";
import { ArchiveMoreFooter } from "@/components/archive-more-footer";
import { Badge } from "@/components/ui/badge";
import { Hint } from "@/components/ui/hint";
import { BlockedBadge, BlockedMark } from "@/components/blocked-badge";
import { ClaudeDesktopButton } from "@/components/claude-desktop-button";
import { DependencyBadge } from "@/components/dependency-badge";
import { CopyPromptButton } from "@/components/copy-prompt-button";
import { LaunchAgentButton } from "@/components/launch-agent-button";
import { OpenInObsidianButton } from "@/components/open-in-obsidian-button";
import { PriorityBadge } from "@/components/priority-badge";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { useT } from "@/lib/i18n";
import { TASK_STATUS_LABEL_KEY } from "@/lib/i18n/labels";
import { parseBody } from "@/lib/task-body";
import { dueTone } from "@/lib/task-due";
import { priorityTintClass } from "@/lib/task-priority";
import { cn } from "@/lib/utils";
import type { Task, TaskPriority } from "@/types";
import type { ArchiveFooterProps } from "@/components/archive-more-footer";

interface Props {
  tasks: Task[];
  /** Footer props while archived tasks are capped; omit when all are drawn. */
  archiveFooter?: ArchiveFooterProps;
  /** Open predecessors per task id; absent for a task that is not waiting. */
  waiting: ReadonlyMap<string, Task[]>;
  onOpen: (task: Task) => void;
  onLaunchAgent: (task: Task) => Promise<unknown>;
  onCopyTaskPrompt: (task: Task) => Promise<unknown>;
  onSendToClaudeDesktop: (task: Task) => Promise<unknown>;
  /** `claude_desktop_mode` setting, shown in the send button's tooltip. */
  claudeDesktopMode: string;
  onOpenInObsidian: (task: Task) => Promise<unknown>;
  onOpenBacklogItem: (task: Task) => void;
  onCyclePriority: (task: Task, next: TaskPriority) => void;
  /** Opens the one-field reason editor (blocking the task if it wasn't). */
  onEditBlocked: (task: Task) => void;
  /** Clears a task's blocked flag along with its note and date. */
  onUnblock: (task: Task) => void;
  onArchive: (task: Task, archived: boolean) => void;
  onDelete: (task: Task) => void;
}

export function TaskList({ tasks, archiveFooter, waiting, onOpen, onLaunchAgent, onCopyTaskPrompt, onSendToClaudeDesktop, claudeDesktopMode, onOpenInObsidian, onOpenBacklogItem, onCyclePriority, onEditBlocked, onUnblock, onArchive, onDelete }: Props) {
  const t = useT();
  if (tasks.length === 0) {
    return (
      <p className="mt-16 text-center text-sm text-muted-foreground">
        {t("task.list.empty")}
      </p>
    );
  }

  return (
    <div className="space-y-1 overflow-y-auto p-3">
      {tasks.map((task) => (
        <ContextMenu key={task.id}>
          <ContextMenuTrigger asChild>
            <div
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-md border bg-background px-3 py-2 hover:border-ring",
                // Skip layout/paint for rows scrolled out of view.
                "[content-visibility:auto] [contain-intrinsic-size:auto_2.75rem]",
                priorityTintClass(task),
                task.archived && "opacity-50",
                // Blocked rows recede, but less than archived ones.
                !task.archived && task.blocked && "opacity-75",
              )}
              onClick={() => onOpen(task)}
            >
              <span className="w-16 shrink-0 font-mono text-[11px] text-muted-foreground">
                {task.id}
              </span>
              <Badge variant="outline" className="shrink-0">
                {t(TASK_STATUS_LABEL_KEY[task.status])}
              </Badge>
              {task.archived && (
                <Badge variant="outline" className="shrink-0">
                  {t("task.list.archivedBadge")}
                </Badge>
              )}
              <span className="min-w-0 flex-1 truncate text-sm">
                {task.blocked && <BlockedMark />}
                {task.title}
              </span>
              {task.blocked && (
                <BlockedBadge
                  note={task.blocked_note}
                  since={task.blocked_since}
                  onEdit={() => onEditBlocked(task)}
                  // Capped so a long reason can't squeeze the title out.
                  className="max-w-[16rem]"
                />
              )}
              {waiting.has(task.id) && (
                <DependencyBadge
                  waiting={waiting.get(task.id) ?? []}
                  className="max-w-[16rem]"
                />
              )}
              {parseBody(task.body).plan && (
                <Hint label={t("task.list.planRecorded")}>
                  <span className="flex shrink-0">
                    <ClipboardList
                      className="size-3"
                      aria-label={t("task.list.planRecorded")}
                    />
                  </span>
                </Hint>
              )}
              {task.tags.map((t) => (
                <Badge
                  key={t}
                  variant="secondary"
                  className="hidden h-5 shrink-0 px-1.5 text-[10px] text-primary/90 lg:inline-flex"
                >
                  #{t}
                </Badge>
              ))}
              {task.project && (
                <span className="shrink-0 text-xs text-muted-foreground">
                  {task.project}
                  {task.backlog ? `/${task.backlog}` : ""}
                </span>
              )}
              <span className="shrink-0 text-xs text-muted-foreground">{task.assignee}</span>
              <PriorityBadge
                priority={task.priority}
                onCycle={(next) => onCyclePriority(task, next)}
                className="shrink-0"
              />
              {task.scheduled && (
                <span className="shrink-0 text-xs text-sky-400/90">
                  {task.scheduled}
                  {task.duration ? ` (${task.duration}m)` : ""}
                </span>
              )}
              {task.due && (
                <span className={cn("shrink-0 text-xs", dueTone(task.due, task.status))}>
                  {task.due}
                </span>
              )}
              {(task.assignee === "claude-code" || task.assignee === "opencode") && (
                <>
                  <CopyPromptButton
                    className="shrink-0"
                    onCopy={() => onCopyTaskPrompt(task)}
                  />
                  <ClaudeDesktopButton
                    className="shrink-0"
                    mode={claudeDesktopMode === "chat" ? "chat" : "code"}
                    onSend={() => onSendToClaudeDesktop(task)}
                  />
                  <LaunchAgentButton
                    className="shrink-0"
                    onLaunch={() => onLaunchAgent(task)}
                  />
                </>
              )}
              <OpenInObsidianButton
                className="shrink-0"
                onOpen={() => onOpenInObsidian(task)}
              />
            </div>
          </ContextMenuTrigger>
          <ContextMenuContent>
            <ContextMenuItem
              disabled={!task.project || !task.backlog}
              onSelect={() => onOpenBacklogItem(task)}
            >
              {t("task.list.openBacklogItem")}
            </ContextMenuItem>
            <ContextMenuSeparator />
            <ContextMenuItem onSelect={() => onEditBlocked(task)}>
              {task.blocked ? t("task.list.editBlockedReason") : t("task.list.markBlocked")}
            </ContextMenuItem>
            {task.blocked && (
              <ContextMenuItem onSelect={() => onUnblock(task)}>
                {t("task.list.unblock")}
              </ContextMenuItem>
            )}
            <ContextMenuSeparator />
            <ContextMenuItem onSelect={() => onArchive(task, !task.archived)}>
              {task.archived ? t("task.list.unarchive") : t("task.list.archive")}
            </ContextMenuItem>
            <ContextMenuSeparator />
            <ContextMenuItem variant="destructive" onSelect={() => onDelete(task)}>
              {t("task.list.deleteEllipsis")}
            </ContextMenuItem>
          </ContextMenuContent>
        </ContextMenu>
      ))}
      {archiveFooter && <ArchiveMoreFooter {...archiveFooter} />}
    </div>
  );
}
