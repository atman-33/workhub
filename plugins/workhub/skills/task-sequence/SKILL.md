---
name: task-sequence
description: Put the open tasks of the workhub board into the order they should be worked, using dependencies, blocks, priority and due dates, then write that order so the sidebar and the app's board show it. Use when the owner asks to sort, rank or sequence tasks, "put them in execution order", or asks which task comes first and wants the board to reflect it.
argument-hint: "[project] [status]"
---

# task-sequence — Order the board by how the work should run

The board's order is the `order` number of each task, kept per status column.
The app's kanban writes it, the mods sidebar and the app both read it. This
skill sets it for the owner: they ask, the agent proposes an order, and once it
is approved the board shows it. Nobody drags rows one by one.

## 1. Read the board

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/task-cli.mjs" list --json
```

Take the tasks that are not archived and not `done`. Scope to the project or
status the owner named; with none, take every open column (`doing`, `review`,
`todo`). Leave `inbox` out unless asked: it holds what is parked.

For each task note: `id`, `title`, `status`, `priority`, `due`, `project`,
`depends_on`, `blocked`. The `waiting-on` column of the plain `list` shows the
predecessors that are not `review` or `done` yet.

## 2. Build the order, column by column

`order` is kept per status, so a sequence is a sequence **inside** one column.
`review` and `doing` read above `todo` on the board, so most of the judgement
is in `todo`.

Within a column, from first to last:

1. **Tasks that unblock others come first.** A task that others `depends_on`
   goes ahead of them, and the one with more dependants goes first. A task
   never sits above a predecessor it waits on.
2. **Ready before waiting.** A task with open predecessors (`waiting-on`
   non-empty) goes after the ready ones, directly behind its predecessors when
   they are in the same column.
3. **`blocked: true` goes last.** The wait is on someone else; it cannot move.
4. **Then `due`**, nearest first, and **`priority`** high → medium → low.
5. **Ties keep the current order**, so the change stays small.

Do not invent a reason. When two tasks are equal on all of the above, say the
call is the owner's rather than ordering by taste.

## 3. Propose, then write

Show the proposal before writing it. Per column: the new order, one short
reason per task that moved, and anything that looks wrong (a loop of
dependencies, a task past its due date, a `blocked` task that has waited long).
Follow the vault's rule for open choices: give the order you recommend and why,
and ask only for the owner's approval of it.

After approval, write it with the CLI. `reorder` puts the listed ids at the top
of their column in that order and numbers the column; ids of several statuses
may be mixed in one call:

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/task-cli.mjs" reorder T-0012 T-0010 T-0034
```

Give `reorder` the whole sequence of a column you are arranging, not a part, or
the tasks you left out keep their old order below it.

To move a single task, `move` is smaller (one file, when there is room):

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/task-cli.mjs" move T-0034 --before T-0010
node "${CLAUDE_PLUGIN_ROOT}/scripts/task-cli.mjs" move T-0034 --after T-0010
```

`move` stays inside one status. Both commands warn on stderr when a task ends
up above a predecessor it depends on; they still write, because the owner may
want exactly that order. Report the warning rather than hiding it.

## Rules

- Never edit `order:` in a task file by hand; use `reorder` / `move`.
- Do not change `status`, `priority`, `due` or `depends_on` to make an order
  look right. If the order exposes a wrong dependency, tell the owner.
- Never reorder `done` tasks; the sidebar lists them by id.
- A change to the order is quiet: no task is started and no task note's text
  changes. Say which columns were written so the owner can look.
