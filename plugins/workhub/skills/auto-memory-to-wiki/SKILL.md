---
name: auto-memory-to-wiki
description: Move what Claude Code's auto-memory holds on this machine into the workhub vault - every entry gets one home (wiki page, project note, identity proposal, or an existing record) and a mapping table. Use once per machine and per auto-memory folder, after the vault is on the wiki layout.
disable-model-invocation: true
argument-hint: "[auto-memory-folder]"
---

# auto-memory-to-wiki

Auto-memory is Claude Code's own store, one folder per machine, user and
working directory. Other agents cannot read it, and it travels with no vault
sync or release, so each machine is migrated where it is. The vault's wiki
replaces it.

Done means: every entry has a row in the mapping table, and each row names
where the knowledge now is.

## Before starting

- The vault has `memory/wiki/SCHEMA.md`. If it does not, apply the app's vault
  template update and run `vault-upgrade` first.
- Read `memory/wiki/SCHEMA.md` (page format, where a fact goes, what stays out)
  and `memory/identity/decision-policy.md`.

## 1. Find the folder

`~/.claude/projects/<working directory, with separators turned into ->/memory/`.
The default is the vault's own folder; the argument overrides it. List the other
`~/.claude/projects/*/memory/` folders that hold files and tell the owner:
sessions in other repositories wrote there, and migrating them is their call.

`MEMORY.md` is the index of the folder, not an entry. State the count of entry
files; that number is what the table must add up to.

## 2. Read every entry and give it one home

Read each file in full. An index line is not enough to place it.

| The entry is | Home |
|---|---|
| Already stated by a rule, `CLAUDE.md`, a repository document, a skill or a vault note | that file; write nothing. Open it and confirm it says so |
| About the machine, an environment or a tool, or spanning projects | a page in `memory/wiki/<topic>/` |
| How the owner likes work done | `memory/wiki/owner/`; when it should hold in every session, also propose it for `decision-policy.md` |
| What one project builds or how it behaves | that project's `design/<area>/`, with a `## History` line |
| How one project is developed (verification, asset locations, run steps) | that project's `dev-notes/` |
| A constraint on particular code | that repository's `.claude/rules/` — propose it; the repository change is its own work |
| No longer true | the table only, with what replaced it |

- Group entries by subject into pages. One page per entry rebuilds the pile.
- Check what an entry claims when the check is cheap (a path, a file, a flag).
  Drop what is superseded and say so; mark what you cannot verify
  `[hypothesis]`.
- A history line keeps the entry's date and names the source:
  `(auto-memory <name>, T-0001)`.
- Secrets and the owner's private material stay out (SCHEMA, "What stays out").

## 3. Identity: propose, then wait

Anything under `memory/identity/` is the owner's. Put the exact lines to add
and their `P-NN` ids in front of them, and change the file only after a yes.
The entry already has a home in `memory/wiki/owner/`, so nothing is lost while
the answer is pending.

## 4. Record

- `_ai/logs/auto-memory-to-wiki-<YYYYMMDD>.md`: the folder, the count, and one
  row per entry (`entry | home | note`), then what is pending.
- `memory/wiki/log.md`: one `ingest` entry naming the pages.
- Count the rows against the file list and fix any gap.

## 5. The originals and the switch

- Ask what to do with the original files. Recommend leaving them where they are:
  once auto-memory is off they are never loaded, and they are the only copy of
  the wording. Move or remove them only on the owner's word.
- Auto-memory is switched off by `"autoMemoryEnabled": false`. In the vault's
  `.claude/settings.json` it covers sessions started in the vault; in
  `~/.claude/settings.json` it covers every directory. Propose the change;
  settings are the owner's.
