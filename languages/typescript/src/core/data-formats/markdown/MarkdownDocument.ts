import type { MarkdownBlock } from "./MarkdownBlock.js";

/** A Markdown document: the text between its front matter's `---` lines, if any, and its blocks in order. */
export interface MarkdownDocument {
  readonly frontMatter: string | null;
  readonly blocks: readonly MarkdownBlock[];
}
