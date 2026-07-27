import matter from "gray-matter";
import { toString } from "mdast-util-to-string";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { visit } from "unist-util-visit";
import { Errors } from "./errors";

export interface ParseOptions {
  gfm: boolean;
  frontmatter: boolean;
  includeAst: boolean;
  sections: boolean;
}

export const defaultOptions: ParseOptions = {
  gfm: true,
  frontmatter: true,
  includeAst: false,
  sections: true,
};

export interface ParsedHeading {
  level: number;
  text: string;
  id: string | null;
}

export interface ParsedSection {
  heading: ParsedHeading | null;
  children: ParsedSection[];
  content: unknown[]; // leaf mdast nodes (paragraphs, lists, tables, code blocks)
}

export interface ParsedTable {
  headers: string[];
  rows: Record<string, string>[];
}

export interface ParsedTaskItem {
  text: string;
  checked: boolean;
}

export interface ParsedTasklist {
  items: ParsedTaskItem[];
}

export interface ParsedList {
  ordered: boolean;
  items: string[];
}

export interface ParsedCodeBlock {
  lang: string | null;
  value: string;
}

export interface ParsedLink {
  text: string;
  url: string;
}

export interface ParseData {
  title: string | null;
  frontmatter: Record<string, unknown> | null;
  headings: ParsedHeading[];
  sections: ParsedSection[];
  tables: ParsedTable[];
  tasklists: ParsedTasklist[];
  lists: ParsedList[];
  codeBlocks: ParsedCodeBlock[];
  links: ParsedLink[];
  paragraphs: string[];
  ast?: unknown;
}

export interface ParseResult {
  success: true;
  data: ParseData;
}

/**
 * idFor(text) — github-style slug for headings.
 * Built locally so the API doesn't depend on an extra lib in MVP.
 */
function slug(text: string): string {
  return (
    text
      .toLowerCase()
      .trim()
      // strip non-alphanumeric except spaces and hyphens
      .replace(/[^\p{L}\p{N}\s-]/gu, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
  );
}

export function parseMarkdown(raw: string, opts: ParseOptions): ParseResult {
  // Separate frontmatter before parsing.
  let frontmatter: Record<string, unknown> | null = null;
  let body = raw;
  if (opts.frontmatter) {
    try {
      const parsed = matter(raw, { excerpt: false });
      if (parsed.data && Object.keys(parsed.data).length > 0) {
        frontmatter = parsed.data as Record<string, unknown>;
      }
      body = parsed.content;
    } catch (_e) {
      // If gray-matter fails (e.g. malformed yaml) we fall back to raw, not fatal.
      body = raw;
    }
  }

  const processor = unified().use(remarkParse);
  if (opts.gfm) processor.use(remarkGfm);
  if (opts.frontmatter) processor.use(remarkFrontmatter, ["yaml", "toml"]);

  const tree = processor.parse(body);

  const headings: ParsedHeading[] = [];
  const _sections: ParsedSection[] = [];
  const tables: ParsedTable[] = [];
  const tasklists: ParsedTasklist[] = [];
  const lists: ParsedList[] = [];
  const codeBlocks: ParsedCodeBlock[] = [];
  const links: ParsedLink[] = [];
  const paragraphs: string[] = [];
  let title: string | null = null;

  visit(tree, (node) => {
    switch (node.type) {
      case "heading": {
        const text = toString(node);
        const h: ParsedHeading = { level: node.depth, text, id: slug(text) };
        headings.push(h);
        if (!title && node.depth === 1) title = text;
        break;
      }
      case "table": {
        // Header row is node.data.align rows; columns named by header text.
        const headersNode = node.children[0];
        if (!headersNode) break;
        const headers = headersNode.children.map((c) => toString(c));
        const rows: Record<string, string>[] = [];
        for (let i = 1; i < node.children.length; i++) {
          const row = node.children[i]!;
          const obj: Record<string, string> = {};
          row.children.forEach((cell, idx) => {
            const h = headers[idx] ?? String(idx);
            obj[h] = toString(cell);
          });
          rows.push(obj);
        }
        tables.push({ headers, rows });
        break;
      }
      case "list": {
        // Detect task lists.
        const items = node.children;
        const hasCheckbox = items.some(
          (it) => it.type === "listItem" && it.checked !== null && it.checked !== undefined,
        );
        if (hasCheckbox) {
          tasklists.push({
            items: items.map((it) => ({
              text: toString(it),
              checked: Boolean(it.checked),
            })),
          });
        } else {
          lists.push({
            ordered: Boolean(node.ordered),
            items: items.map((it) => toString(it)),
          });
        }
        break;
      }
      case "code": {
        codeBlocks.push({ lang: node.lang ?? null, value: node.value });
        break;
      }
      case "link": {
        links.push({ text: toString(node), url: node.url });
        break;
      }
      case "paragraph": {
        paragraphs.push(toString(node));
        break;
      }
    }
  });

  // Hierarchy-aware sections: walk top-level (post-frontmatter-mdast) tree.
  let sectionsRoot: ParsedSection[] = [];
  if (opts.sections) {
    sectionsRoot = buildSections(tree as unknown as { children: MdastNodeLike[] });
  }

  const data: ParseData = {
    title,
    frontmatter,
    headings,
    sections: sectionsRoot,
    tables,
    tasklists,
    lists,
    codeBlocks,
    links,
    paragraphs,
  };
  if (opts.includeAst) data.ast = tree as unknown;

  // 422-style soft warning handled by router, not here.
  if (
    !title &&
    headings.length === 0 &&
    tables.length === 0 &&
    tasklists.length === 0 &&
    lists.length === 0 &&
    codeBlocks.length === 0 &&
    links.length === 0 &&
    paragraphs.length === 0 &&
    !frontmatter
  ) {
    throw Errors.unprocessable("Markdown parsed but no recognizable elements were found");
  }

  return { success: true, data };
}

/**
 * buildSections(trees) — recursively build a hierarchy of ParsedSection based
 * on heading depth. Non-heading siblings are attached as `content` to the
 * nearest enclosing section. Top-level content (before any heading) is
 * placed under a synthetic section with heading: null.
 */
function buildSections(root: { children: MdastNodeLike[] }): ParsedSection[] {
  const top: ParsedSection = { heading: null, children: [], content: [] };
  const stack: ParsedSection[] = [top];

  for (const child of root.children) {
    if (child.type === "heading") {
      const h: ParsedHeading = {
        level: Number(child.depth),
        text: toString(child as never),
        id: slug(toString(child as never)),
      };
      const node: ParsedSection = { heading: h, children: [], content: [] };

      // Pop until we find a parent with strictly smaller depth.
      while (stack.length > 1 && (stack[stack.length - 1]?.heading?.level ?? 0) >= h.level) {
        stack.pop();
      }
      stack[stack.length - 1]?.children.push(node);
      stack.push(node);
    } else {
      // Attach leaf node to current section's content.
      stack[stack.length - 1]?.content.push(leafOf(child));
    }
  }

  return top.children;
}

interface MdastNodeLike {
  type: string;
  depth?: number;
  [key: string]: unknown;
}

function leafOf(node: unknown): unknown {
  // We deliberately keep raw mdast nodes for content; leaf mdast is small enough.
  return node;
}
