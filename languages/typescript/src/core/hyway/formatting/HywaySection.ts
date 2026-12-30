import type { MarkdownBlock } from "../../data-formats/markdown/MarkdownBlock.js";

/** A heading of a hyway file, null for what stands before the first one, and the blocks under it. */
export interface HywaySection {
  readonly heading: Extract<MarkdownBlock, { kind: "heading" }> | null;
  readonly blocks: readonly MarkdownBlock[];
}
