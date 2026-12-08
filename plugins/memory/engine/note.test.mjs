/**
 * The note format and its types (T-0368).
 *
 * The properties worth pinning are the ones that decide whether the owner can
 * still write a note by hand: what counts as an observation, what counts as a
 * link, and that a type never rejects anything. The field lists themselves are
 * not pinned — they are meant to change.
 */
import { describe, expect, it } from "vitest";
import { observationsOf, parseFrontmatter, parseNote, relationsOf } from "./lib/note.mjs";

const DECISION = `---
title: Rate limiting
type: decision
status: open
tags: [api, throughput]
aliases:
  - Throttling
---

# Rate limiting

Bursts at the window boundary were the whole problem, and [[Public API]] is
where it showed.

## Observations
- [decision] Token bucket over a fixed window #api #infra (per endpoint)
- [rationale] A fixed window lets a client send 2x the limit across a boundary
- [alternative] Fixed window
- [alternative] Leaky bucket
- [ ] not an observation
- [x] also not one
- [see the docs](https://example.com)

## Relations
- affects [[Public API]]
- supersedes [[Rate limiting v1]]
- [[Loose End]]
`;

describe("parseFrontmatter", () => {
  it("reads scalars, inline lists and block lists", () => {
    const { frontmatter } = parseFrontmatter(DECISION);
    expect(frontmatter.title).toBe("Rate limiting");
    expect(frontmatter.type).toBe("decision");
    expect(frontmatter.tags).toEqual(["api", "throughput"]);
    expect(frontmatter.aliases).toEqual(["Throttling"]);
  });

  it("treats a note without frontmatter as all body", () => {
    const { frontmatter, body } = parseFrontmatter("# Plain\n\ntext\n");
    expect(frontmatter).toEqual({});
    expect(body).toContain("# Plain");
  });

  it("does not turn an empty key into a list", () => {
    const { frontmatter } = parseFrontmatter("---\ndecided:\ntitle: x\n---\nbody\n");
    expect(frontmatter.decided).toBe("");
  });
});

describe("parseNote", () => {
  const note = parseNote(DECISION);

  it("reads categorized facts with their tags and context", () => {
    const decision = note.observations.find((o) => o.category === "decision");
    expect(decision.text).toBe("Token bucket over a fixed window");
    expect(decision.tags).toEqual(["api", "infra"]);
    expect(decision.context).toBe("per endpoint");
  });

  it("keeps a repeated category as separate facts", () => {
    expect(observationsOf(note, "alternative")).toEqual(["Fixed window", "Leaky bucket"]);
  });

  it("ignores task checkboxes and Markdown links", () => {
    // Both are ordinary Markdown a note is allowed to contain; reading them as
    // facts is how a store fills up with nonsense nobody wrote on purpose.
    const categories = note.observations.map((o) => o.category);
    expect(categories).not.toContain(" ");
    expect(categories).not.toContain("x");
    expect(categories).not.toContain("see the docs");
  });

  it("reads typed links, and gives an untyped one the weakest honest meaning", () => {
    expect(relationsOf(note, "affects")).toEqual(["Public API"]);
    expect(relationsOf(note, "supersedes")).toEqual(["Rate limiting v1"]);
    expect(relationsOf(note, "relates_to")).toEqual(["Loose End"]);
  });

  it("leaves a wiki-link in prose out of the relations", () => {
    // Only list items are edges. A link mid-sentence is a reference, and
    // promoting it would make every mention look like a deliberate connection.
    expect(note.relations.map((r) => r.target)).not.toContain("Public API's");
    expect(note.relations).toHaveLength(3);
  });
});
