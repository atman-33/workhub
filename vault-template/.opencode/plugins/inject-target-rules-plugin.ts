import { Plugin } from "@opencode/plugin";
import { injectRuleHook } from "./lib/rule-injection.ts";

// A target repository's own instructions, rules and skill catalog
// (workhub inject-target-rules.mjs).
export default Plugin.define({
  id: "inject-target-rules",
  async setup(ctx) {
    await injectRuleHook(ctx, {
      script: "hooks/harness/inject-target-rules.mjs",
      source: "inject-target-rules-plugin",
      intro:
        "The tool call above touched a registered target project. Follow this guidance for that repository.",
    });
  },
});
