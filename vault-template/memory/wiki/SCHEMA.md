---
title: Wiki schema
type: memory-instructions
updated: 2026-12-08
---

# Wiki schema

How the wiki is laid out, read and written. Read this before writing a page.
The app manages this file and replaces it on update; instructions of your own
go in `CLAUDE.local.md`.

## Layers

| Layer | Where | How it reaches a session |
|---|---|---|
| Identity | `memory/identity/` | Pushed: read in full every session, capped |
| Wiki | `memory/wiki/`, and each project's `design/` and `dev-notes/` | Pulled: grep it when the question calls for it |
| Raw | `memory/sources/`, `_ai/logs/`, the conversation log | Pulled only when the wiki has no answer |

The wiki is the record of what is understood. Raw material is where it came
from.

## Where a fact goes

Scope decides, not the kind of content. Each fact has one home; every other
page links to it.

| Scope | Home |
|---|---|
| One project's spec, decisions and history (what it builds) | that project's `design/<area>/` |
| How one project is developed: verification, asset locations, check steps, environment | that project's `dev-notes/` |
| Several projects, environment, tools, how the owner works | `memory/wiki/<topic>/` |
| A constraint on particular code | that repository's `.claude/rules/` |
| The owner's own reference material | `knowledge/` (write there when asked) |
| What every session needs to know about the owner | `memory/identity/` |
| An external document taken in | `memory/sources/`, then the pages it informs |

## Reading

Grep, in this order, and stop when the question is answered:

1. `summary:`, `tags:` and titles in `memory/wiki/` and the project's
   `design/` and `dev-notes/`. Try two or three wordings, in each language the vault uses.
2. The body of those pages.
3. `memory/sources/` and `_ai/logs/`.
4. Past conversations, when the `memory` plugin is installed.

Recent changes: `grep "^## \[" memory/wiki/log.md | tail`.

## Page format

For pages in `memory/wiki/`. A project's `design/` and `dev-notes/` notes keep
their own shape (see below).

```markdown
---
title: <subject>
type: wiki
summary: One line saying what the page answers
tags: [topic]
updated: YYYY-MM-DD
---

# <subject>

## Current understanding

How it is now, as one integrated explanation.

## History

- 2026-12-08 [decision] What was chosen. Why. What was rejected. (T-0001)
- 2026-12-01 [lesson] What happened. What to do next time. (T-0002)

## Related

- [[another-page]]
```

- `summary` and `tags` are how a page is found, so every page has both.
- All three sections are required, and their headings stay in English, as written. The text under them
  follows the vault's Language setting.
- `## Current understanding` is rewritten as the understanding changes. A
  change of substance also gets a `## History` line.
- `## History` is append-only, newest first, one line per entry: date, one tag
  (`[decision]`, `[lesson]`, `[fact]`, `[hypothesis]`), the content, and its
  source (task id, source file or URL). A reversed decision gets a new line;
  the old one stays.
- `## Related` holds at least one `[[wikilink]]`. A page nothing links to and
  that links nowhere is an orphan.

### Project `design/` and `dev-notes/` notes

These notes follow the same principle in their own shape: what the note says
now is the current understanding, rewritten in place (in a `design/` note, the
spec section), and the decision memo or `## History` is the history. They keep
their own frontmatter and headings; leave them as they are. When a note has
nowhere to record a settled call, add a `## History` section. The three fixed
headings are not required there: a lint checks `design/` notes for orphans
only, and checks for a missing `## Related` in `memory/wiki/` only.

## Names and links

- One page per subject. Search before creating, and add to the page that
  covers the subject.
- File and topic folder names are kebab-case in any script. A page name stays
  stable, because links resolve by it.
- A topic folder may hold a `README.md` as a hub that explains the topic and
  links its main pages.
- There is no central index: `summary` and `tags` are the index.
- Move a page that is no longer true or needed to `archive/`.

## Writing back

Write when something would otherwise be rediscovered: a decision and its
reason, a lesson, a fact about the environment that took effort to find, and
at the end of a task what it taught. Creating a page and appending history are
done without asking. Merging pages, removing content, and anything under
`identity/` is proposed to the owner first.

State only what you verified. Mark the rest `[hypothesis]`, and update it once
it is checked.

## What stays out

- Command output, debug logs and throwaway working notes: `_ai/logs/` or
  `_ai/state/`
- Task progress: the task's `## Results`
- A restatement of a rule already in `CLAUDE.md` or `.claude/rules/`
- Copies or summaries of the owner's private material in `knowledge/`
- Secrets, credentials and tokens

## Sources

A file in `memory/sources/` is the original as received, with where it came
from and the date. It is written once and left unchanged. Corrections and
interpretation go in the wiki pages.

## Log

Append one entry to `memory/wiki/log.md` for each ingest, write-back and lint:

```markdown
## [2026-12-08] ingest | <title>
Pages created or updated, in a line or two.
```

`<op>` is `ingest`, `query` (a write-back) or `lint`. Add new entries at the
end of the file.
