import type { MarkdownDocument } from "./MarkdownDocument.js";
import { MarkdownReader } from "./parsing/MarkdownReader.js";

/**
 * The front matter and blocks of a Markdown document. Reads front matter, headings (`#` to
 * `######`), code blocks (indented four spaces, or fenced) and paragraphs; lists, quotes and
 * tables stay as the text of their paragraph. Any text is a document, so this never throws.
 */
export function getParsedMarkdown(text: string): MarkdownDocument {
  return new MarkdownReader(text).readDocument();
}
