# workhub-claude-mods

Claude Code **mods** for a [workhub](https://github.com/atman-33/workhub) vault.
A mod changes Claude Code's own interface; this plugin carries them separately
from the required `workhub` plugin so that a mod problem never reaches it and
people who do not use the app are not affected.

## workhub-tasks

A sidebar pane listing the vault's tasks:

- sections Doing, Review, ToDo and today's Done (Inbox is off until you turn it on);
- rows inside a section follow the task's `order` (the position the app's board
  keeps; smallest on top), and tasks never ordered come last, by id. Ask Claude
  to put the tasks in execution order (the `workhub` plugin's `task-sequence`
  skill, or `task-cli reorder`) and the pane shows it on its next refresh. Done
  stays in id order;
- a project filter, remembered across sessions;
- the task id opens the task note in Obsidian, the `▤` glyph opens its backlog
  item (Windows `rundll32`, macOS `open`, Linux `xdg-open`);
- a terminal narrower than 144 columns holds the pane back at session start; the
  first prompt you send brings it up (a pane you closed yourself stays closed);
- when the pane is closed, a quiet `Tasks` row above the prompt opens it again;
  `/workhub-tasks` does the same.

- a `⋯` dropdown at the end of each row: Done / Doing / ToDo / Review / Inbox / Archive as the row's status allows (ToDo, Doing and Review can go to Done; Done goes back to Review, Doing or ToDo), plus Mark blocked / Clear blocked. One pick does it; the app moves a task back. The change is made by the `workhub` plugin's `task-cli` (the newest installed copy; Archive needs `workhub` 0.54.0 or later);
- the `📎` button at the end of each row attaches the task to your next prompt: the pane shows
  `Attached: T-XXXX` and the next message you send carries the task's id, title, status, project and note
  path as context Claude reads (the transcript shows only your own text). Attached once, then cleared.
  Picking more rows attaches more; a task already attached is not added twice, and a `/command` prompt
  keeps the attachments for the next plain prompt. While something is attached, a
  `📎 Attached` line sits right above the prompt box; pressing `T-XXXX ✕` there takes that task off. This is the Claude counterpart of the Antigravity
  pane's paperclip (`updateModelContext`);
- Inbox is hidden by default; the `▸ Inbox (N)` toggle next to the Done count shows it, and the choice is remembered.
- a `[Status | Today]` view toggle next to Inbox (remembered across sessions): `Today` merges today's `scheduled` tasks (`YYYY-MM-DD HH:MM` + optional `duration` in minutes) with the events read from `<vault>/daily-schedule/YYYY-MM-DD.md` (`- HH:MM-HH:MM [Label] Title` lines; the label is optional and shown as written, `MTG` in yellow, `休憩` in gray, others in blue; an untagged event has none) in chronological order, shows a thin red horizontal `NOW` line (`●━━━━ HH:MM`) at the current time folds what is over (a done task, or an event or free slot whose end has passed) behind a `Finished (N)` toggle remembered across sessions, keeping a task past its time and not done in view (dimmed), computes free slots (15+ min) and remaining free time across the vault's `work_hours` setting (`<vault>/.workhub/settings.json`, default `09:00-18:00`, overridable per day via `hours: HH:MM-HH:MM` in the daily schedule file), and lists unscheduled open tasks in a collapsible section below. With the Inbox toggle on, the inbox tasks are listed under it; a task scheduled for today is on the timeline whatever its status, inbox included. The `Ask Claude` button attaches the rest of today (events, scheduled tasks and free slots, across every project) to your next prompt, so you can ask Claude where a task fits; `Schedule ✕` above the prompt takes it off. In `Status` view, tasks scheduled for today also show their `HH:MM` start time beside their id.

A row that is held says so on the same line, before its title: a red `ban` icon
with the days since `blocked_since` (the title then ends with the
`blocked_note`), and a yellow hourglass with the first predecessor from
`depends_on` that is not in review or done yet (`T-0010`, or `T-0010+1` for
more). The dependency mark clears by itself once those tasks reach review or
done, as in the app; an id
that matches no task is ignored. A waiting task's `⋯` menu has no Doing, which
`task-cli` would refuse. Inbox rows carry both marks as well; their menu has no
Mark blocked / Clear blocked. Task titles are drawn one text step smaller than the
section headings (on Claude Code 2.1.330 or later; an older engine refuses a
text size and would blank the pane, so it keeps the normal size). The task id stays at full size: a `Button` whose label is a
`Text` is refused by older Claude Code engines and blanks the whole pane.

The pane refreshes every 15 seconds. Right-click menus and drag and drop are not offered: a mod's API has neither for a pane's rows.

## Folder and branch

A row above the prompt shows the session's folder with its parent, and the
checked-out branch (a short commit id when HEAD is detached; no branch outside a
git folder). The branch is read on every draw. When the row is too narrow it
gives up the parent folder; the folder name and the branch are kept. While the
pane is closed the `Tasks` row sits on top, on a line of its own. How full the
context window is is not shown: Claude Code Desktop shows that itself.

## Files the session wrote

Once the session has written a file inside the vault (Write, Edit, MultiEdit,
NotebookEdit), a `Files (N)` dropdown joins the same row, newest first (30 at
most). Picking one opens it in Obsidian. A dropdown stands in for an accordion: a
mod's Box has no vertical scroll, and the engine scrolls a long dropdown itself.
`tasks/`, `_ai/`, `.claude/` and `.workhub/` are left out (written as a matter of
course), as is anything outside the vault. The list is rebuilt from the transcript
when a session starts or resumes. Files made through Bash are not seen.

## Where it runs

Only inside a workhub vault. At session start the mod walks up from the
session's directory looking for a folder with both `tasks/` and `_ai/`. If there
is none it registers nothing and draws nothing, so it is safe at user scope.

## Install

Enable it from the workhub app's **Plugins** tab, or:

```
/plugin install workhub-claude-mods@workhub-marketplace
```

A mod is loaded when the session starts; open a new session after enabling it.
Requires a Claude Code build that supports `modules` in `hooks/hooks.json`.
Claude Code only: OpenCode has no equivalent.

## Develop

```
claude plugin validate plugins/workhub-claude-mods
claude plugin test plugins/workhub-claude-mods
```
