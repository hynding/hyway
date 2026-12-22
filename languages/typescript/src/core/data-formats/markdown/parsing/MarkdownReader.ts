import { FRONT_MATTER_MARKER, MARKDOWN_CODE_INDENT } from "../constants/index.js";
import type { MarkdownBlock } from "../MarkdownBlock.js";
import type { MarkdownDocument } from "../MarkdownDocument.js";

const LINE_BREAK = /\r\n?|\n/;
const HEADING = /^(#{1,6})[ \t]+(.*)$/;
const OPENING_FENCE = /^(`{3,}|~{3,})(.*)$/;

const isBlank = (line: string): boolean => line.trim() === "";

const isIndentedCode = (line: string): boolean =>
  !isBlank(line) && line.startsWith(MARKDOWN_CODE_INDENT);

/** Whether the line starts a block that may follow a paragraph with no blank line between. */
const isBlockStart = (line: string): boolean => HEADING.test(line) || OPENING_FENCE.test(line);

/** Reads a Markdown text line by line into its front matter and blocks. */
export class MarkdownReader {
  private readonly lines: readonly string[];
  private readonly blocks: MarkdownBlock[] = [];
  private index = 0;

  constructor(text: string) {
    this.lines = text.split(LINE_BREAK);
  }

  readDocument(): MarkdownDocument {
    const frontMatter = this.readFrontMatter();
    while (this.index < this.lines.length) this.readBlock();
    return { frontMatter, blocks: this.blocks };
  }

  /** The line at `index`, or a blank one past the end. */
  private getLine(index: number): string {
    return this.lines[index] ?? "";
  }

  private readFrontMatter(): string | null {
    if (this.getLine(0).trimEnd() !== FRONT_MATTER_MARKER) return null;
    const end = this.lines.findIndex(
      (line, index) => index > 0 && line.trimEnd() === FRONT_MATTER_MARKER,
    );
    if (end < 0) return null;
    this.index = end + 1;
    return this.lines.slice(1, end).join("\n");
  }

  private readBlock(): void {
    const line = this.getLine(this.index);
    if (isBlank(line)) this.index += 1;
    else if (HEADING.test(line)) this.readHeading();
    else if (OPENING_FENCE.test(line)) this.readFencedCode();
    else if (isIndentedCode(line)) this.readIndentedCode();
    else this.readParagraph();
  }

  private readHeading(): void {
    const [, hashes = "", text = ""] = HEADING.exec(this.getLine(this.index)) ?? [];
    const line = this.index + 1;
    this.blocks.push({ kind: "heading", line, level: hashes.length, text: text.trim() });
    this.index += 1;
  }

  /** A paragraph runs to a blank line, a heading or a fence. */
  private readParagraph(): void {
    const start = this.index;
    const rest = this.lines.slice(start + 1);
    const length = rest.findIndex((line) => isBlank(line) || isBlockStart(line));
    this.index = length < 0 ? this.lines.length : start + 1 + length;
    const text = this.lines.slice(start, this.index).join("\n");
    this.blocks.push({ kind: "paragraph", line: start + 1, text });
  }

  /** An indented block runs to its last indented line, across the blank lines between. */
  private readIndentedCode(): void {
    const start = this.index;
    const rest = this.lines.slice(start);
    const stop = rest.findIndex((line) => !isBlank(line) && !isIndentedCode(line));
    const within = stop < 0 ? rest : rest.slice(0, stop);
    this.index = start + within.findLastIndex(isIndentedCode) + 1;
    const text = this.lines
      .slice(start, this.index)
      .map((line) => (isBlank(line) ? "" : line.slice(MARKDOWN_CODE_INDENT.length)))
      .join("\n");
    this.blocks.push({ kind: "code", line: start + 1, text, fence: null, language: null });
  }

  /** A fenced block runs to a line of the same fence, or to the end when none closes it. */
  private readFencedCode(): void {
    const start = this.index;
    const [, fence = "", info = ""] = OPENING_FENCE.exec(this.getLine(start)) ?? [];
    const rest = this.lines.slice(start + 1);
    const length = rest.findIndex((line) => line.trimEnd() === fence);
    const end = length < 0 ? this.lines.length : start + 1 + length;
    const text = this.lines.slice(start + 1, end).join("\n");
    const language = info.trim() === "" ? null : info.trim();
    this.blocks.push({ kind: "code", line: start + 1, text, fence, language });
    this.index = end + 1;
  }
}
