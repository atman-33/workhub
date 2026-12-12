---
paths:
  - ".claude/**"
  - ".opencode/**"
---

# Vault harness internals (maintainer notes)

These notes load only while editing the vault's own harness machinery (the
`paths` above). This file is app-managed — the workhub template ships it and
an app update replaces it — so do not add to it. Harness notes of your own go
in `vault-harness-local.md` beside it, which the template seeds once and never
touches again (T-0382).

- Skills, hooks, agents, and MCP launchers come from Claude Code plugins
  (workhub repo `plugins/`, declared in `.claude/settings.json`). Plugins
  cannot ship `.claude/rules` — the rules in this folder and `rules-ex/` are
  the only harness pieces that live in the vault itself.
- `.claude/rules-ex/` is a custom extension powered by the
  `workhub@workhub-marketplace` plugin's `inject-extended-rules` hook;
  without that plugin enabled nothing in it is injected.
- OpenCode carries no copy of any skill: it reads `.claude/skills/` itself, and
  its plugins register the enabled Claude plugins' skills where they are
  installed. `.opencode/agent/` is generated from `.claude/agents/` when
  OpenCode starts — edit the source.
- Vault-local skills live in `.claude/skills/<name>/SKILL.md` and agents in
  `.claude/agents/<name>.md`. Neither path is in `_ai/template-manifest.json`,
  so `apply_vault_template` never touches them. On a name collision the plugin
  version wins.
- The mcp-serena plugin's serena MCP launcher pins Python 3.11; if serena
  fails with an OpenSSL error, check that the launcher still passes
  `--python 3.11` (not 3.12+).
