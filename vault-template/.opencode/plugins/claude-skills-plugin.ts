import { Plugin } from "@opencode/plugin";
import { discoverPluginSkills } from "../scripts/lib/claude-plugin-sync-core.mjs";
import { normalizePath } from "./lib/project-context-core.ts";

// Registers the skills of the enabled harness plugins straight from where
// Claude Code installed them: no copy, so nothing to fall out of date. Which
// plugins are enabled is read at startup. The vault's own `.claude/skills` need
// nothing here; OpenCode finds them itself.
export default Plugin.define({
  id: "claude-skills",
  async setup(ctx) {
    const skills = discoverPluginSkills({ cwd: normalizePath(ctx.location.directory) });
    if (skills.length === 0) return;

    await ctx.skill.transform((draft) => {
      for (const skill of skills) draft.add(skill as never);
    });
  },
});
