# wiki-ingest — unattended mode

`--unattended` runs the ingest headless for scheduled/automated maintenance
(the workhub app's vault-tidy routine launches it this way). There is no human
in the loop, so the interactive confirmation steps cannot be used: instead of
asking, this mode **auto-processes only what is unambiguous and safe, and
defers everything else to a review task** on the board (plus a machine-readable
pending list), so deferred items are visible and instructable instead of
sitting silently in the log.

Arguments:

| Argument | Effect |
|----------|--------|
| `--unattended` | Enable headless mode (no prompts; defer instead of asking) |
| `--stale-days N` | Only consider inbox files whose mtime is ≥ N days old (default 7) |
| `--exclude <dir>,...` | Skip these inbox subfolders entirely (default `_wip`) |

## Selection

1. Scan `inbox/` for `.md` files, then drop:
   - `inbox/**/README.md` (structural notes — always excluded)
   - anything under an excluded subfolder (`inbox/<dir>/**` for each `--exclude`
     entry; default `inbox/_wip/`) — this is the user's "not ready to file yet"
     holding area
   - files whose mtime is newer than `--stale-days` days ago (still being edited)
   - files already listed in `_ai/state/tidy-pending.json` whose mtime is older
     than that JSON file's own mtime — they were deferred on a previous run and
     nothing changed since, so re-classifying them would only burn tokens. A
     pending file the user has edited *after* the last deferral is a candidate
     again (it may now be classifiable).
2. The remaining files are the unattended candidates.

## Auto-file vs. defer

Only the filing path runs unattended. A **source** (written elsewhere) is
left in `inbox/` and goes through the deferred-items flow below with the reason
`external source, waiting for ingest`: folding it into pages is judged with the
owner.

For each of the other candidates, run the normal READ → ANALYZE → PLAN
classification, then:

- **Auto-file** only when ALL of these hold: classification confidence is high,
  a single existing target container clearly fits, no new subdirectory is
  needed, and no rename is needed (or the filename is clearly temporary/
  low-information per the canonicalization rules). Perform the MOVE →
  FRONTMATTER → WIKILINK → BACKLINK → INDEX steps as usual.
- **Defer (do not move)** and record a `pending-review` entry in the log when
  any of these is true: confidence is low, multiple containers are plausible, a
  new subdirectory would be required, a rename needs human judgement, or an
  existing `design/` note already covers the subject (a merge). Never
  create folders and never rename ambiguous files unattended — these need a
  human. Leave the file in place and route it through the review task below.
  (The **review task is the one exception** to the no-tasks-unattended rule;
  never create any other task unattended.)

## Deferred items → pending list + review task

When this run ends with one or more deferred items (and also to clean up after
previous runs), do both of the following:

**1. Maintain `_ai/state/tidy-pending.json`** (renamed from `_ai/memory/` in
T-0390; as of T-0392 always write it at the new path — a vault that has not
run the vault-upgrade migration still has its old list stranded under
`_ai/memory/tidy-pending.json`, which the app's notice covers) — the
machine-readable pending list the workhub app's pre-check reads to avoid
re-launching the agent for files a human still has to look at.
Rewrite the whole file each run:

```json
{
  "task": "T-0061",
  "updated": "2026-07-19T21:00:00+09:00",
  "files": [
    {
      "path": "inbox/random idea.md",
      "reason": "low confidence (2 plausible containers)",
      "proposal": "knowledge/product-ideas/ (new folder) or projects/workhub/"
    }
  ]
}
```

- `path` is vault-relative with forward slashes.
- Carry over still-unresolved entries from the previous file, **dropping any
  whose file no longer exists at that path** (the human resolved it).
- If nothing is pending anymore, write `"files": []` (keep the file).

**2. Create or update the single review task.** Deferred items must surface on
the task board where the human can see them, edit the proposals, and hand the
task to an agent — not only in a log nobody reads.

- Look in `_ai/index/tasks.json` for an existing open review task: tag
  `#tidy-review` with status `inbox`, `todo`, or `doing`. If the index is
  missing or stale, fall back to scanning `tasks/*.md` frontmatter.
- **If one exists**, update it: refresh the checklist in `## Description` to
  match the current pending list (add new items, drop resolved ones) and bump
  `updated`. Do not touch other frontmatter or the `## Results` section.
- **If none exists**, create `tasks/T-#### Vault tidy - review deferred inbox items.md`
  from `templates/task.md`, taking the next free `T-####` id from
  `_ai/index/tasks.json` (the app is the id authority — if the index is
  missing, skip task creation, log the fact, and leave the pending list as the
  only record). Frontmatter: `status: inbox`, `assignee: me`,
  `priority: low`, `tags: [tidy-review]`, today's `created`/`updated`.
- `## Description` format — one block per deferred file so the human can edit
  the plan in place, then assign the task to an agent to execute it:

  ```markdown
  Unattended vault tidy deferred these inbox files. For each item, edit the
  plan as needed, delete items to leave alone, then assign this task to an
  agent — it will execute the remaining plans (creating approved folders /
  renames), update the indexes, and clear `_ai/state/tidy-pending.json`.

  ### inbox/random idea.md
  - reason deferred: low confidence (2 plausible containers)
  - proposed target: knowledge/product-ideas/ (new folder)
  - alternative: projects/workhub/
  - rename: none
  ```

- **Language** — write the review task's title and `## Description` prose in the
  language the caller's prompt asks for (the workhub app passes its **Task file
  language** setting into the unattended tidy prompt); with no such
  instruction, write them in English. This covers those two parts only:
  frontmatter values, `_ai/state/tidy-pending.json`, and the `memory/wiki/log.md`
  entries stay in English, and vault-relative paths are quoted verbatim.
- An agent later executing this task treats each surviving block as an
  **approved** plan: perform MOVE → FRONTMATTER → WIKILINK → BACKLINK → INDEX
  for it (folder creation and renames listed in the block are pre-approved by
  the human's edit), remove its entry from `tidy-pending.json`, and log
  normally.

## Logging

Append **one** entry per run at the end of `memory/wiki/log.md`, with a line
per file under it. Log entries stay in English.

```
## [2026-07-19] ingest | unattended run
Auto-filed 1, pending-review 1, skipped-fresh 2. Review task T-0061.
- Deploy notes -> knowledge/infra/
- random idea: pending-review, low confidence (2 plausible containers)
```

Skip the `Review task` sentence when nothing is pending and no open review task
exists.
