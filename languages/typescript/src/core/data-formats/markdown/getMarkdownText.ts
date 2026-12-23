import { FRONT_MATTER_MARKER, MARKDOWN_CODE_INDENT } from "./constants/index.js";
import type { MarkdownBlock } from "./MarkdownBlock.js";
import type { MarkdownDocument } from "./MarkdownDocument.js";

const getIndentedText = (text: string): string =>
  text
    .split("\n")
    .map((line) => (line === "" ? "" : `${MARKDOWN_CODE_INDENT}${line}`))
    .join("\n");

const getBlockText = (block: MarkdownBlock): string => {
  if (block.kind === "heading") return `${"#".repeat(block.level)} ${block.text}`;
  if (block.kind === "paragraph") return block.text;
  if (block.fence === null) return getIndentedText(block.text);
  const body = block.text === "" ? "" : `${block.text}\n`;
  return `${block.fence}${block.language ?? ""}\n${body}${block.fence}`;
};

/**
 * A document as Markdown text: its front matter, then its blocks with one blank line between
 * them, ending in a line break. A document with nothing in it is the empty text.
 */
export function getMarkdownText(document: MarkdownDocument): string {
  const { frontMatter, blocks } = document;
  const opening =
    frontMatter === null ? [] : [`${FRONT_MATTER_MARKER}\n${frontMatter}\n${FRONT_MATTER_MARKER}`];
  const parts = [...opening, ...blocks.map(getBlockText)];
  return parts.length === 0 ? "" : `${parts.join("\n\n")}\n`;
}
