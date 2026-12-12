import { Plugin } from "@opencode/plugin";
import { injectRuleHook } from "./lib/rule-injection.ts";

// The workspace's own `.claude/rules-ex` rules
// (workhub inject-extended-rules.mjs).
export default Plugin.define({
  id: "inject-extended-rules",
  async setup(ctx) {
    await injectRuleHook(ctx, {
      script: "hooks/harness/inject-extended-rules.mjs",
      source: "inject-extended-rules-plugin",
      intro:
        "The tool call above touched a file covered by workspace extended rules. Follow this guidance.",
    });
  },
});
