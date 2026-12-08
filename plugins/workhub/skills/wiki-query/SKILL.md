---
name: wiki-query
description: Answer a question from what the workhub vault knows - the wiki (memory/wiki and project design notes) first, then saved sources and work reports, then past conversations - and write a good new answer back as a page. Use when the user asks how something was decided or done, what is known about a subject, says "recall" or "思い出して", or wants an answer across several notes.
argument-hint: "<question>"
---

# wiki-query — ask the wiki, and leave it better

Query is one of the wiki's three operations (with `wiki-ingest` and
`wiki-lint`). Layout and page format: `memory/wiki/SCHEMA.md`.

## 1. Search, in this order

Stop as soon as the question is answered.

1. **Wiki frontmatter and titles**: `summary:`, `tags:` and titles in
   `memory/wiki/`, and in `projects/NNNN-*/design/` for a project question.
2. **Wiki bodies.** `## History` holds the settled calls and their reasons.
3. **Raw**: `memory/sources/` and `_ai/logs/`.
4. **Past conversations**, only when 1-3 have no answer or the exact wording
   matters: the `memory-recall` skill. Skip this step when the `memory` plugin
   is not installed, and say so.

Matching is literal. Before concluding there is nothing, try two or three
wordings, in each language the vault uses.

```bash
grep -rniE "^(title|summary|tags):.*(term|語)" memory/wiki projects/*/design
grep -rniE "term|語" memory/wiki projects/*/design
grep "^## \[" memory/wiki/log.md | tail      # what changed recently
```

The question may be about something other than agent knowledge. Then look where
it lives instead:

| Question about | Look in |
|---|---|
| the owner's reference material | `knowledge/_index.md`, then `knowledge/` |
| a project's plans, items and deliverables | `projects/NNNN-<name>/` (`README.md` first) |
| task status | `_ai/index/tasks.json` |
| what happened in a period | `memory/wiki/log.md`, `journal/` |
| what refers to a note | `[[name]]` across the vault |

`inbox/**/README.md` files explain folders; leave them out of answers.

## 2. Answer

- Answer the question that was asked, then cite each source with a
  `[[wikilink]]` (a conversation by date and task id).
- Say what is not on record, and what rests on a `[hypothesis]` or on a
  conversation alone.
- When two places disagree, say so. Do not pick one silently.

## 3. Write back

Write back when the answer cost real work and would be asked again: it was put
together from several places, found only in raw material, or showed a page to
be out of date. A fact read straight off one page needs nothing.

Creating a page and appending history are done without asking; report them.
Merging pages and removing content are proposed first.

1. Find the home by scope (`SCHEMA.md`, "Where a fact goes").
2. Update the page that covers the subject; create one only when none does.
   Edit the lines that change, and add a `## History` line with the source.
3. Link it under `## Related`.
4. Append to `memory/wiki/log.md`:

   ```
   ## [2026-12-08] query | <the question, shortened>
   Updated memory/wiki/<topic>/<page>.md.
   ```

Answers about the owner's private material in `knowledge/` stay in the chat.
