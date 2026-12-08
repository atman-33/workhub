import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { checkWiki, wikilinks } from "./wiki-check.mjs";

let vault;
const write = (path, text) => {
  mkdirSync(dirname(join(vault, path)), { recursive: true });
  writeFileSync(join(vault, path), text);
};
const page = (title, { links = "[[home]]", extra = "" } = {}) =>
  `---\ntitle: ${title}\ntype: wiki\nsummary: about ${title}\ntags: [t]\nupdated: 2026-12-01\n---\n\n` +
  `## Current understanding\n\n${extra}\n\n## History\n\n## Related\n\n- ${links}\n`;
const issues = (options) =>
  checkWiki(vault, { now: Date.parse("2026-12-08"), ...options }).map((f) => `${f.issue} ${f.path}`);

beforeEach(() => {
  vault = mkdtempSync(join(tmpdir(), "wiki-check-"));
  write("home.md", "# home\n");
});
afterEach(() => rmSync(vault, { recursive: true, force: true }));

describe("wikilinks", () => {
  it("reads aliases, headings and table escapes, and skips code", () => {
    const text = "[[a|b]] [[c#d]] | [[e\\|f]] | `[[g]]`\n```\n[[h]]\n```\n";
    expect(wikilinks(text)).toEqual(["a", "c", "e"]);
  });
});

describe("checkWiki", () => {
  it("passes a complete page", () => {
    write("memory/wiki/tools/git.md", page("git"));
    expect(issues()).toEqual([]);
  });

  it("reports a broken link, and resolves paths and frontmatter aliases", () => {
    write("knowledge/x/old-name-moved.md", "---\naliases:\n  - old name\n---\n");
    write("memory/wiki/a.md", page("a", { links: "[[old name]] [[x/old-name-moved]] [[gone]]" }));
    expect(checkWiki(vault, { now: Date.parse("2026-12-08") })).toEqual([
      { issue: "BROKEN_LINK", path: "memory/wiki/a.md", detail: "[[gone]]" },
    ]);
  });

  it("reports an orphan in the wiki and in design notes, ignoring log mentions", () => {
    write("memory/wiki/a.md", page("a", { links: "nothing" }));
    write("memory/wiki/log.md", "[[a]]\n");
    write("projects/0010-p/design/spec.md", "# spec\n");
    expect(issues().sort()).toEqual([
      "ORPHAN memory/wiki/a.md",
      "ORPHAN projects/0010-p/design/spec.md",
    ]);
  });

  it("requires summary, tags and the fixed sections in memory/wiki only", () => {
    write("memory/wiki/a.md", "[[home]]\n");
    write("projects/0010-p/design/spec.md", "[[home]]\n");
    expect(issues()).toEqual([
      "MISSING_SUMMARY memory/wiki/a.md",
      "MISSING_TAGS memory/wiki/a.md",
      "MISSING_SECTION memory/wiki/a.md",
      "MISSING_SECTION memory/wiki/a.md",
      "MISSING_SECTION memory/wiki/a.md",
    ]);
  });

  it("checks the other zones for broken links and untagged orphans only when asked", () => {
    write("knowledge/x/tagged.md", "---\ntags: [a]\n---\n[[gone]]\n");
    write("archive/lost.md", "# lost\n");
    expect(issues()).toEqual([]);
    expect(issues({ zones: true }).sort()).toEqual([
      "BROKEN_LINK knowledge/x/tagged.md",
      "ORPHAN archive/lost.md",
    ]);
  });

  it("reports stale pages, hypotheses and duplicate names", () => {
    write("memory/wiki/x/a.md", page("a", { extra: "- 2026-12-01 [hypothesis] maybe (T-0001)" }));
    write("memory/wiki/y/a.md", page("a"));
    expect(issues({ staleDays: 1 }).sort()).toEqual([
      "DUPLICATE_NAME memory/wiki/x/a.md, memory/wiki/y/a.md",
      "HYPOTHESIS memory/wiki/x/a.md",
      "STALE memory/wiki/x/a.md",
      "STALE memory/wiki/y/a.md",
    ]);
  });
});
