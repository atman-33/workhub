---
title: Memory — router
type: memory-router
updated: 2026-12-08
---

# Memory

Everything durable an agent knows, in three folders. The split is by **how
something reaches a session**.

| Folder | Reaches a session | Lifetime |
|---|---|---|
| `identity/` | **Always**, in full | Permanent, capped: a new entry replaces one |
| `wiki/` | When searched with grep | Grows: pages are updated, history is appended |
| `sources/` | When the wiki has no answer | Written once, left unchanged |

[[wiki/SCHEMA|wiki/SCHEMA.md]] says how pages are read and written, and where
a fact goes. Project knowledge lives in the project's `design/` and
`dev-notes/`, path-bound
constraints in a repository's `.claude/rules/`, and the owner's own reference
material in `knowledge/`.

The Markdown is the record. Any index or database built from it is a cache.

## Caps

`identity/` is read in full every session, so it stays small enough to read in
one pass. Reaching a cap is the signal to consolidate.

| Layer | Cap |
|---|---|
| `identity/` notes | 8 |
| One `identity/` note | 120 lines (the decision policy is counted in entries instead: 50, 3 lines each) |

## Known failure modes

Add to this list when the same memory mistake happens twice.

- *(nothing recorded yet)*
