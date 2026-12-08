---
name: wiki-ingest
description: Take material into the workhub vault - an external document (URL, PDF, article, someone else's file) is saved to memory/sources/ and folded into the wiki, and the owner's own notes from inbox/ are filed into projects/knowledge/archive. Use when the user hands over a source to learn from, or when notes land in inbox/ or a path needs filing.
argument-hint: "[url-file-or-folder]"
---

# wiki-ingest — take material in

Ingest is one of the wiki's three operations (with `wiki-query` and
`wiki-lint`). Read `memory/wiki/SCHEMA.md` before writing a page: it has the
page format, where a fact goes and what stays out.

## First: whose material is it

Decide this per item, because it settles where the item goes.

| The item is | Examples | Path |
|---|---|---|
| **A source**: written elsewhere, kept to learn from | a URL, a PDF, an article, a paper, a manual, a clipping, someone else's document | [Source path](#source-path) |
| **The owner's own note** | an idea, a meeting memo, a diary-like record, their reference material | [Filing path](#filing-path) |

The owner's own material is filed where it belongs and stays theirs: nothing of
it is copied or summarized into the wiki. When the owner asks to put a point
from their note on record, write that point only. When an item is not clearly
one or the other, ask.

When their note holds knowledge wider than one project (an environment trap, how
to use a tool) and a wiki page covers that subject, add one link to the filed
note under that page's `## Related`, and nothing else, so a grep still leads
there.

## Source path

1. **Save the original** as `memory/sources/YYYY-MM-DD-<slug>.<ext>`. It is
   written once and not edited afterwards.
   - A file (inbox note, PDF, image): move or copy it as it is.
   - A URL: save the fetched text, under frontmatter `title`, `source: <url>`,
     `fetched: YYYY-MM-DD`. Say so when only part of the page could be read.
   - A newer version of a source is a new file; the old one stays.
2. **Search the wiki** for every subject the source touches: `summary:`,
   `tags:`, titles and bodies in `memory/wiki/`, and the `design/` and
   `dev-notes/` of a project it concerns. Try two or three wordings, in each language the vault uses.
3. **Update the page that covers the subject.** Create a page only when none
   does. One source often touches several pages.
   - Rewrite `## Current understanding` for what changed, and add a
     `## History` line naming the source file.
   - Edit the lines that change; leave the rest of the page as it is.
   - Where the source disagrees with the page, write both and say which is
     unverified. Do not silently replace one with the other.
   - A claim you have not checked is `[hypothesis]`.
4. **Link** the pages under `## Related`.
5. **Log** in `memory/wiki/log.md` (below).

Report the source file and each page created or updated.

## Filing path

The rest of this document: it moves the owner's note to its home.

| Zone | Contents |
|------|----------|
| `inbox/` | raw input landing zone, the default ingest source |
| `projects/NNNN-<name>/` | notes tied to an active project: the owning backlog item's folder (`backlog/B-NNN-*/`, `NNN-` numbering), project-wide design (what the project builds and how it behaves) into `design/`, how the project is developed into `dev-notes/` |
| `knowledge/<topic>/` | the owner's reference material, by topic |
| `archive/` | completed, historical, or inactive material |
| `journal/` | daily/weekly notes, **never an ingest target or source** |
| `tasks/` | task board: actionable items become tasks (see TASK step) |

## Usage

```
/wiki-ingest <url>                # Take in a source
/wiki-ingest                      # Process all eligible files in inbox/
/wiki-ingest path/to/file.md      # Process a specific file
/wiki-ingest path/to/folder/      # Process all eligible .md files in a folder
/wiki-ingest --unattended [--stale-days N] [--exclude <dir>,...]
                                # Headless mode for scheduled/automated runs:
                                # only stale files, auto-file the unambiguous,
                                # log the rest as pending-review (see below)
```

## Structural README Exception

- Treat `inbox/**/README.md` as structural guidance notes, not ingest candidates.
- Exclude these README files from default inbox scans and folder-based batch ingest.
- If one is passed explicitly, stop and ask the user before any move, rename,
  frontmatter, summary, wikilink, backlink, or index action.

## Execution Flow

For each document to ingest:

### 1. READ
- Read full document content
- Extract existing frontmatter (preserve if present)
- Identify document type: note, reference, meeting, idea, log, paper, etc.
- Note content length (affects summarization decision)

### 2. ANALYZE
- Read relevant `_index.md` files for context (NOT full documents — token-efficient)
- Determine classification:

| Signal | Classification |
|--------|---------------|
| Belongs to a registered project (see `.claude/project-context.json`) or an existing `projects/NNNN-<name>/` | `projects/NNNN-<name>/` |
| Actionable: todo, request, bug report, concrete idea to implement | propose a **task** (see step 3-T) — the note itself still gets filed |
| The owner's own how-to, reference or collected notes | `knowledge/<topic>/` |
| Ongoing life/work domain knowledge with no end date | `knowledge/<topic>/` |
| Completed, historical, inactive | `archive/` |
| Diary-like daily record | suggest `journal/` but ask user |
| Unclear | Ask user |

- Identify related existing documents by topic, tags, or content overlap
- Identify the best existing container folder inside the target zone
- Propose a canonical title and filename before moving the file

### 3. PLAN PLACEMENT
- Decide the full destination before writing anything:
  - target zone, target container subdirectory, canonical filename
- Default to **subdirectory-first** placement for `projects/`, `knowledge/`, and `archive/`
- Topic folders under `knowledge/` are lowercase kebab-case in any script —
  Japanese is fine (e.g. `knowledge/infra/`, `knowledge/仕事関連/`) — per the
  vault layout
- Reuse an existing folder when there is a strong semantic match
- If no suitable folder exists, propose a new subdirectory and **ask the user before creating it**
- Do not place newly ingested files directly in a zone root unless the user
  explicitly prefers a standalone note, or no meaningful container exists yet
  and the user declines creating one
- If the plan includes a rename, show `old name -> new name` in the confirmation summary
- When confidence is low or multiple containers are plausible, ask user

### 3-T. TASK (actionable items)
When a note (or a section of it) is actionable:
- Offer to create a task on the board. If the user agrees:
  - Read `_ai/index/tasks.json` to find the next free `T-####` id
    (the workhub app is the id authority — if the index is missing or stale,
    ask the user to create the task in the app instead)
  - Create `tasks/T-#### <title>.md` from `templates/task.md` with
    `status: inbox`, `assignee: me`, today's `created`/`updated`
  - Put the actionable summary in `## Description` and wikilink the source note
- The source note is still filed normally; the task links to it, not replaces it.

### 4. MOVE
- Move file to the planned subdirectory (create the approved folder if needed)
- Rename during the move when the canonical filename is approved
- If already in the correct container with the correct filename, skip move/rename

### 5. FRONTMATTER
Add or update frontmatter fields:

```yaml
---
title: Document Title
created: 2026-04-05          # preserve original if exists
type: note                    # note|reference|meeting|idea|log|paper
tags:
  - "#proj/project-name"      # if project-related
  - "#type/reference"         # document type
  - "#topic/kubernetes"       # subject matter
related:
  - "[[Related Document]]"    # discovered relationships
source: https://...           # URL or citation (if applicable)
---
```

- `title` should normally match the canonical filename without the `.md` extension
- Never touch the frontmatter of files under `tasks/` beyond the TASK step above

### 6. SUMMARIZE (long documents only)
For documents over 500 words:
- Generate a concise summary after frontmatter (under 200 words)
- Format: `> **Summary:** ...` callout block

### 7. WIKILINK — Create Forward Links
Scan document content for existing vault entities:
- Document titles → `[[Document Title]]`
- Project names → `[[project-name]]`
- Technical terms matching existing docs → `[[term]]`

Rules: link first occurrence only per term; skip code blocks, URLs, and
frontmatter; maximum ~10 auto-links per document; don't link common words.

### 8. BACKLINK — Update Related Documents
For each strongly related document (max 3):
- Check if it already references the new doc
- If not, append to its `## Related Documents` section (create if missing):
  `- [[New Document]] — brief context`
- Never add backlinks into `tasks/` bodies outside the `## Results` section

### 9. INDEX — Update Indexes
- Add or refresh the entry in the target zone's `_index.md`
  (`projects/_index.md`, `knowledge/_index.md`, or `archive/_index.md`);
  entries point at container folders, or at standalone notes the user kept in the root
- Maintain sort order within the index

### 10. LOG
Append one entry at the end of `memory/wiki/log.md`, in the format of
`SCHEMA.md`:

```
## [2026-04-05] ingest | Document Title
Filed to knowledge/infra/, updated 2 notes, created task T-0043.
```

## Placement and Naming Rules

### Container Selection Rules
- `projects/`: always place documents inside a project folder named after the project, and inside it, into the owning backlog item's folder (`backlog/B-NNN-*/`) with `NNN-` numbering in tens (`NNN-T-XXXX-<title>.md` for task outputs) — never loose at the project root. Project-wide knowledge that belongs to no single item goes to `design/` when it is about what the project builds and how it behaves (`status: draft` while under discussion), and to `dev-notes/` when it is about how the project is developed. The closed root set (`README.md`, `prd.md`, `roadmap.md`, `links.md`, `glossary.md`, `_index.md`) is never an ingest target
- `design/` keeps one note per subject (the vault's
  `.claude/rules/projects.md`, *Design notes*). Before planning a move into it,
  read the area's `README.md` and notes. When a note already covers the subject,
  plan a **merge** instead: fold the content into that note and move the
  original to `archive/<project-slug>/`, marked as a record that is no longer
  updated. Show both paths in the plan and merge only after approval
- `knowledge/`: place documents inside a topic folder; topic names describe a
  durable theme, not a one-off document title
- `archive/`: preserve the source container name when practical; otherwise
  propose an archive container first
- Existing loose notes may remain as-is; **folder-first applies to new ingest by default**

### Filename Canonicalization Rules
- Determine the canonical title in this priority order:
  1. Existing frontmatter `title`  2. H1 heading  3. First meaningful section heading  4. Current filename
- Keep an already clear filename when it matches the canonical title closely
- Rename low-information or temporary filenames such as `Untitled`, `IMG_1234`,
  `meeting notes`, `copy`, `final`, `draft`, or date-only names missing the subject
- Filename patterns when renaming:
  - `YYYY-MM-DD｜Title` for date-centric records (sessions, meetings, logs, events)
  - `Title` for evergreen concept or reflection notes
  - `Domain｜Artifact` for reusable prompts, procedures, templates, reference material
- Keep the note language; do not translate titles just to normalize filenames
- Remove Windows-invalid characters and collapse redundant whitespace/punctuation
- Ask the user before renaming when the current filename is still meaningful,
  or when the note may already be referenced from elsewhere in the vault

### Confirmation Summary Format
Before executing any filing, present the full per-file plan and wait for approval — even when every move targets an existing folder with no rename or new task:

```text
Proposed ingest plan
- source: inbox/...
- target: knowledge/<topic>/
- folder action: reuse existing | create new folder
- filename: old-name.md -> new-name.md
- task: none | create T-#### "title" (status: inbox)
- confidence: high|medium|low
- rationale: why this folder and filename fit
Proceed?
```

## Batch Mode

When processing multiple files (inbox/ or a folder):
1. Collect all eligible files first, excluding `inbox/**/README.md`
2. Classify all at once (cross-document decisions are better)
3. Build one combined placement plan covering new folders, renames, and proposed tasks
4. Ask once for approval of the full plan, in every batch — no silent moves
5. Process moves, links, and backlinks after approval
6. Update indexes once at end (not per-file)
7. Single batch log entry

Sources in a batch take the source path one by one; show them in the plan with
their `memory/sources/` names.

## Unattended Mode

`--unattended` is the headless run of the app's vault-tidy routine. Read
[unattended.md](unattended.md), beside this file, and follow it.

## Obsidian CLI Integration

When available:
```bash
obsidian search query="related term"     # find related docs
obsidian backlinks file="Document"       # check existing backlinks
obsidian tags                            # verify tag consistency
```
Fallback (no CLI): Grep for related terms, Glob for file discovery, Read
frontmatter for existing tags/links.

## Safety Rules

- **Never delete** the original file — move only
- **Never edit** a file under `memory/sources/` once it is saved
- **Never ingest from or into** `journal/`, `tasks/`, `templates/`, `_ai/`, or `attachments/`
- **Folder-first is the default** for new ingest in projects, knowledge, and archive
- **Never ingest** `inbox/**/README.md` during default scans or batch processing
- **Respect the hold folder**: `inbox/_wip/` (and any other configured exclude
  folder) is a "not ready to file yet" area — never ingest its contents during
  default scans, batch processing, or unattended runs
- **Never create** a new subdirectory or task without explicit user approval
  (sole exception: the single unattended review task described above)
- **Ask user** before renaming files, unless the filename is clearly temporary or low-information
- **Verify every destination** before moving: confirm the target folder exists; never move into an assumed path (T-0077)
- **Ask user** when classification confidence is low or multiple containers are plausible
- **Do not reorganize** existing notes into folders unless the user asks for cleanup
- **When filing, never modify** the note's content beyond frontmatter and summary
- **Preserve** all existing wikilinks and formatting
- Perform rename/move decisions **before** generating new links, backlinks, or index entries
