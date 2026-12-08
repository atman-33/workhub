---
name: memory-recall
description: Search the verbatim past conversations of a workhub vault's agent sessions. Use as the last step of wiki-query, when the wiki and saved sources have no answer, or when the user asks what was actually said in an earlier session.
argument-hint: "[query] [days]"
---

# memory-recall — search past conversations

Every session's Q&A pairs are kept in `_ai/state/memory.db`, on this machine
only. They are raw material: what is understood lives in the vault's wiki, so
search that first (the `wiki-query` skill) and come here when it has no answer
or the exact wording matters.

## Steps

1. Parse the arguments: a free-text query and an optional day window.
2. **Search.**

   ```bash
   # recent timeline (no query)
   node "${CLAUDE_PLUGIN_ROOT}/engine/cli.mjs" recent --limit 20

   # search all time
   node "${CLAUDE_PLUGIN_ROOT}/engine/cli.mjs" recall "<query>" --limit 5

   # search the last N days only
   node "${CLAUDE_PLUGIN_ROOT}/engine/cli.mjs" recall "<query>" --days 30 --limit 5
   ```

   Add `--full` to print untruncated texts when the clipped output is not
   enough. With no hits, widen the window stepwise (30 → 90 → 180 days → all
   time) before concluding the topic was never discussed.

3. **Synthesize, don't dump**: answer the user's actual question, citing
   conversations by date (and task id when present). A conversation records
   what was said at the time, not what was settled: where the wiki disagrees,
   say so. A finding worth keeping goes back to the wiki (`wiki-query`, step 3).

## Notes

- Needs the engine: if the CLI reports it is not set up, run the
  `memory-setup` skill first (or tell the user to).
- Also works from OpenCode or a plain terminal — it is just a Node CLI.
