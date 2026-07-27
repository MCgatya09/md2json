import { describe, expect, it } from "vitest";
import { defaultOptions, parseMarkdown } from "../src/parser";

const sample = `---
title: Sample Doc
tags: [a, b]
---

# Project Alpha

Intro paragraph with a [link to x](https://x.com).

## Task List

- [x] Setup project
- [ ] Write documentation
- [ ] Deploy to production

## Features

| Feature  | Status   | Priority |
|----------|----------|----------|
| Auth     | Complete | High     |
| Dashboard| WIP      | Medium   |

### Code

\`\`\`typescript
const x: number = 1;
\`\`\`

- item one
- item two
- item three

1. ordered one
2. ordered two
`;

describe("parseMarkdown", () => {
  it("extracts frontmatter and title", () => {
    const r = parseMarkdown(sample, defaultOptions);
    expect(r.success).toBe(true);
    expect(r.data.title).toBe("Project Alpha");
    expect(r.data.frontmatter?.title).toBe("Sample Doc");
    expect((r.data.frontmatter?.tags as unknown[])?.length).toBe(2);
  });

  it("extracts headings with levels and slug ids", () => {
    const r = parseMarkdown(sample, defaultOptions);
    expect(r.data.headings.map((h) => h.level)).toEqual([1, 2, 2, 3]);
    expect(r.data.headings[1]?.id).toBe("task-list");
  });

  it("extracts a GFM table with headers and rows", () => {
    const r = parseMarkdown(sample, defaultOptions);
    expect(r.data.tables.length).toBe(1);
    const t = r.data.tables[0]!;
    expect(t.headers).toEqual(["Feature", "Status", "Priority"]);
    expect(t.rows.length).toBe(2);
    expect(t.rows[0]?.Feature).toBe("Auth");
    expect(t.rows[1]?.Priority).toBe("Medium");
  });

  it("extracts tasklists with checked state", () => {
    const r = parseMarkdown(sample, defaultOptions);
    expect(r.data.tasklists.length).toBe(1);
    const tl = r.data.tasklists[0];
    if (!tl) throw new Error("missing tasklist");
    const items = tl.items;
    expect(items.length).toBe(3);
    expect(items[0]?.checked).toBe(true);
    expect(items[1]?.checked).toBe(false);
  });

  it("extracts regular lists separately from tasklists", () => {
    const r = parseMarkdown(sample, defaultOptions);
    expect(r.data.lists.length).toBe(2);
    const unordered = r.data.lists.find((l) => !l.ordered);
    const ordered = r.data.lists.find((l) => l.ordered);
    expect(unordered?.items.length).toBe(3);
    expect(ordered?.items).toEqual(["ordered one", "ordered two"]);
  });

  it("extracts code blocks with lang", () => {
    const r = parseMarkdown(sample, defaultOptions);
    expect(r.data.codeBlocks.length).toBe(1);
    expect(r.data.codeBlocks[0]?.lang).toBe("typescript");
    expect(r.data.codeBlocks[0]?.value).toContain("const x");
  });

  it("extracts links with text and url", () => {
    const r = parseMarkdown(sample, defaultOptions);
    const link = r.data.links.find((l) => l.url === "https://x.com");
    expect(link?.text).toBe("link to x");
  });

  it("builds a hierarchy-aware section tree", () => {
    const r = parseMarkdown(sample, defaultOptions);
    expect(r.data.sections.length).toBe(1); // top-level sections = Project Alpha subtree under synthetic null? No, Project Alpha becomes first section.
    // Project Alpha is H1 -> top-level section [0]
    expect(r.data.sections[0]?.heading?.text).toBe("Project Alpha");
    // Under Project Alpha: Task List, Features
    expect(r.data.sections[0]?.children.length).toBe(2);
    expect(r.data.sections[0]?.children[0]?.heading?.text).toBe("Task List");
    expect(r.data.sections[0]?.children[1]?.heading?.text).toBe("Features");
    // Under Features: Code (H3)
    expect(r.data.sections[0]?.children[1]?.children.length).toBe(1);
    expect(r.data.sections[0]?.children[1]?.children[0]?.heading?.text).toBe("Code");
  });

  it("throws 422 when input has no recognizable elements", () => {
    expect(() => parseMarkdown("   \n\n  \t\n", defaultOptions)).toThrow();
  });

  it("respects includeAst", () => {
    const r = parseMarkdown("# Hello", { ...defaultOptions, includeAst: true });
    expect(r.data.ast).toBeDefined();
  });
});
