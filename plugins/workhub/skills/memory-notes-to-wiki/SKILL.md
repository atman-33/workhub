---
name: memory-notes-to-wiki
description: Fold the decision notes left in a vault's memory/notes/ into wiki pages - each project's design/ or dev-notes/, and memory/wiki/ for what spans projects - moving every original to archive/memory-notes/ with a mapping table. Use once per vault after the move to the wiki layout, split into one run per project, and again before a release to pick up notes written since.
disable-model-invocation: true
argument-hint: "[census | <project-slug> | (none)]"
---

# memory-notes-to-wiki

Before the wiki, every call the owner settled became its own note in
`memory/notes/`. Hundreds of single notes cannot be read as "how it is now";
a wiki page can. This skill turns the pile into pages: the current
understanding rewritten, each note kept as one history line, the original moved
aside.

It is judgement work, not a conversion: which page, which section, whether a
later note overrides an earlier one. No script does it.

Done means: the notes the run took on are gone from `memory/notes/`, each has a
row in the mapping table, and each row names where its content now is.

## Before starting

- The vault is on the wiki layout: `memory/wiki/SCHEMA.md` exists and
  `vault-upgrade` reports migration `003` as done.
- Read `memory/wiki/SCHEMA.md` (where a fact goes, the page format, what stays
  out) and `.claude/rules/projects.md` (Design notes).
- Commit the vault first. Every move below is one `git mv`, and a clean tree
  is what makes the run reviewable and revertible.

## 1. Census and split

```bash
node "${CLAUDE_PLUGIN_ROOT}/skills/memory-notes-to-wiki/scripts/notes-census.mjs" --vault <vault>
```

It counts the notes by project and marks archived projects and slugs with no
folder. `--project <slug>` lists one project's files; `--json` gives every
note with its date, type and warning.

The census reads a note's content before its file name: frontmatter
`project:`, then the project of the task the note names, then a project slug
or README `alias` in its title or name (or the only one in its body). The
`NNNN-` a file name starts with comes last, because project numbers were
reassigned over time: a `0010-` note may belong to a project that once had
that number. The census is a first sort, not the answer:

- A note whose clues disagree, or that only its number places, is listed under
  *to check by hand*. Read it and decide; its census project is only the
  strongest clue.
- A task clue can be wrong too: a note is sometimes written in a session
  working another project's task. When the body plainly names another project,
  the body wins.

Plan one run per project. Runs that write the same `design/` go one after the
other, never in parallel; other runs may go side by side. Split a project of
more than about 80 notes into serial runs, by design area or by date. File
each run as a task when the owner wants them tracked, and get the split
approved before the first run.

## 2. Read every note and give it one home

Read each note in full; the title alone does not place it, and neither does
the census. Confirm each note's project from what it says. One found to belong
to another run goes to that run's list in the table, not into this run's pages.

| The note is | Home |
|---|---|
| What a live project builds or how it behaves | that project's `design/<area>/` note on the subject |
| How a live project is developed (verification, assets, run steps) | that project's `dev-notes/` |
| About several projects, tools, the environment, or how the owner works | `memory/wiki/<topic>/` |
| About an archived project, and no live project follows it | nothing new: the table says so |
| About an archived project, and a live successor still follows it | the successor's `design/<area>/`, with the origin named |
| Already stated where it belongs (a design note, a rule, `decision-policy.md`) | that file; open it and confirm. Write nothing |
| Overridden by a later call | its history line only, beside the call that replaced it |
| `(none)` in the census | read it and place it by the rows above |

- **Group by subject.** Twenty notes on one control scheme become one page's
  history, not twenty pages.
- **A `design/` or `dev-notes/` note keeps its own shape.** Rewrite its spec
  section to the current call; add the history under its existing history or
  decision section, or under a new `## History` when it has none. Search the
  area's `README.md` and notes before creating one; a new note goes into the
  area README.
- **A project without `design/`** gets one: areas by subject, each with a
  `README.md` as its table of contents, and `design/` added to the project
  README's *Where things live*.
- **A `memory/wiki/` page** follows the SCHEMA page format exactly.
- **One history line per note:** the note's `decided` (or `created`) date, one
  tag (`[decision]`, `[lesson]`, `[fact]`), the call with its reason and the
  rejected option folded into one sentence, and its source:
  `(T-0123, memory-notes/<file name>)`. Newest first.
- Secrets and the owner's private material stay out (SCHEMA, *What stays
  out*): a private call is recorded as its outcome only, or not at all.

## 3. Move the originals

`git mv memory/notes/<file> archive/memory-notes/<file>`, file name unchanged.
Never delete. Wikilinks to a note resolve by its name, so links into the
archive keep working.

## 4. Record

- `_ai/logs/memory-notes-to-wiki-<project>-<YYYYMMDD>.md`: the run's scope,
  the note count, and one row per note (`note | home | note`), then anything
  left for later (a note sent to another run, a question for the owner).
- `memory/wiki/log.md`: one `ingest` entry naming the pages written.
- Rerun the census: the run's notes are gone, and the table has as many rows
  as notes taken on.
- Run the `wiki-lint` checker over what was written.

## 5. The last run

Until every session runs a plugin version with this layout, older ones may
still write to `memory/notes/`. Just before the release (or once every machine
has updated), run the census again and fold in whatever is there by the same
steps. The work is finished when `memory/notes/` is empty. Removing the folder
is the owner's call.
