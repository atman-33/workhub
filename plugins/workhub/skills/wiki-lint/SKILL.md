---
name: wiki-lint
description: Health check for what the workhub vault knows - broken links, orphan pages, contradictions, stale statements, missing summaries and duplicate pages in the wiki, plus the note zones and the decision policy. Fixes what is safe and records the rest as proposals. Use periodically (weekly), when the wiki feels noisy, or when the user asks to lint or tidy the knowledge base.
argument-hint: "[--report-only]"
---

# wiki-lint — keep the wiki worth reading

Lint is one of the wiki's three operations (with `wiki-ingest` and
`wiki-query`). Layout and page format: `memory/wiki/SCHEMA.md`. A wiki only
grows unless something prunes it, and this is that something.

With `--report-only`, change nothing but the log entry.

## What may be changed without asking

| Finding | Do |
|---|---|
| Missing `summary` or `tags` | Write them from the page |
| Missing `## Related`, orphan | Add the link when the related page is evident |
| Broken link | Repoint it when exactly one note is evidently meant (a rename) |
| A statement the code or a newer entry shows to be wrong | Rewrite `## Current understanding` and add a `## History` line saying what showed it |
| Merging or splitting pages, removing content, moving a page to `archive/` | Propose |
| Two pages that disagree, with nothing to settle it | Propose: ask which is true |
| Anything under `memory/identity/` | Propose |

Never delete, never rename a page to tidy up (links resolve by name), and leave
`memory/sources/` as it is.

## 1. Mechanical checks

The script is `scripts/wiki-check.mjs` beside this file:

```bash
node "${CLAUDE_PLUGIN_ROOT}/skills/wiki-lint/scripts/wiki-check.mjs" --vault <vault> --zones
```

It reports `BROKEN_LINK`, `ORPHAN`, `MISSING_SUMMARY`, `MISSING_TAGS`,
`MISSING_SECTION`, `STALE` (not updated for 180 days), `HYPOTHESIS` (unverified
lines) and `DUPLICATE_NAME`. `design/` notes are checked for links and orphans
only. `--zones` adds broken links and untagged orphans in the rest of
`projects/`, `knowledge/` and `archive/`: report those, and leave notes in the
owner's zones as they are.

## 2. Reading checks

The script cannot judge meaning. Read the pages changed since the last lint
(`grep "^## \[" memory/wiki/log.md`), the `STALE` and `HYPOTHESIS` ones, and
their neighbours under `## Related`:

- **Contradictions**: two pages, or a page's `## Current understanding` and its
  newest `## History` line, that cannot both be true.
- **Stale statements**: work since finished, a decision since reversed, a path
  or command that no longer exists. Check before rewriting.
- **Duplicates**: two pages on one subject, found by comparing `summary:` lines.
  Propose which one stays and what moves into it.
- **Unverified**: check a `[hypothesis]` that is cheap to check, and update it.
- **Misplaced**: a fact whose scope says it belongs elsewhere (`SCHEMA.md`,
  "Where a fact goes"), or content `SCHEMA.md` says stays out.
- **Lessons that keep recurring**: when the same lesson has been recorded twice,
  propose the skill or `.claude/rules/` change that would prevent it, linking
  the page. A proposal the owner turns down goes into that page's `## History`,
  so it is not made again.

## 3. The rest of the vault

Report these; do not fix beyond what is noted.

| Check | Condition |
|---|---|
| Index drift | `projects/_index.md`, `knowledge/_index.md`, `archive/_index.md` do not match the folders. `/kb-index` repairs them |
| Inbox pileup | `inbox/` holds items older than 14 days: suggest `/wiki-ingest` |
| Finished projects | a finished project still outside `archive/` |
| Garbled text | `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-mojibake.mjs" --vault <vault>` |

For garbled text, give a restore hint (`git log --oneline -- <file>`, then
compare the last good commit with `HEAD`) and **never auto-fix**: the file may
hold edits made after the damage.

`${CLAUDE_PLUGIN_ROOT}` is the folder two levels above this file.

## 4. Decision policy and identity size

`memory/identity/` is read in full every session, so it is capped. The `memory`
plugin measures it; skip this step, and say so, where that plugin is not
installed.

```bash
node "<memory plugin>/engine/cli.mjs" doctor   # the cap: lines
node "<memory plugin>/engine/cli.mjs" axes     # policy entries nobody has cited
```

For an overrun, propose which entries to merge, drop or move to a wiki page,
and what each loses. For an uncited entry, propose one of: keep (high stakes),
localize (move to a path-scoped rule or a skill) or demote (a duplicate, out of
date, or already enforced by code). Which rule survives is the owner's call.

## 5. Record and report

Append to `memory/wiki/log.md`. Proposals go in the entry, so they survive a
run nobody watched:

```
## [2026-12-08] lint | weekly
Fixed 3 (2 summaries, 1 link). Proposals:
- Merge memory/wiki/tools/a.md into b.md: same subject; a's history moves over.
- memory/wiki/x.md and y.md disagree about <fact>: which is true?
```

Before adding proposals, read the previous lint entry: carry over what is still
open and drop what was answered. Report the counts, what was fixed, one line
each, and the proposals with what each one costs.
