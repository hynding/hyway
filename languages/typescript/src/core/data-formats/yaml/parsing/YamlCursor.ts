import { YamlError } from "../YamlError.js";
import { isLineBreak, isWhiteSpace, isWhiteSpaceOrLineBreak } from "./characters/index.js";
import { ANY_INDENT, BYTE_ORDER_MARK, DOCUMENT_MARKER_LENGTH, END } from "./constants/index.js";
import type { CursorState } from "./CursorState.js";

/** Whether comments are skipped too: they may sit between nodes but not inside multi-line scalars. */
type Comments = "skip-comments" | "keep-comments";

/** Reads YAML text one character at a time and tracks the line and indentation it is on. */
export class YamlCursor {
  readonly input: string;
  /** Length of the text being read, without the end marker. */
  readonly length: number;
  /** Length of the text as given, for error positions at the end of the stream. */
  private readonly sourceLength: number;
  position = 0;
  line = 0;
  lineStart = 0;
  lineIndent = 0;
  firstTabInLine = -1;

  constructor(source: string) {
    const nullIndex = source.indexOf(END);
    const text = withoutByteOrderMark(withFinalLineBreak(source));
    this.sourceLength = withoutByteOrderMark(source).length;
    this.input = text + END;
    this.length = text.length;
    if (nullIndex !== -1) this.failAt(nullIndex, "null byte is not allowed in input");
  }

  /** The character at the cursor, or `offset` characters after it. */
  peek(offset = 0): string {
    return this.input[this.position + offset] ?? END;
  }

  /** Moves one character forward and returns the new current character. */
  advance(): string {
    this.position += 1;
    return this.peek();
  }

  isAtEnd(): boolean {
    return this.peek() === END;
  }

  /** Where the cursor is, to come back to after a lookahead. */
  save(): CursorState {
    const { position, line, lineStart, lineIndent, firstTabInLine } = this;
    return { position, line, lineStart, lineIndent, firstTabInLine };
  }

  restore(state: CursorState): void {
    Object.assign(this, state);
  }

  /** Fails when the current line was indented with a tab. */
  failOnTabIndent(): void {
    if (this.firstTabInLine !== -1) {
      this.failAt(this.firstTabInLine, "tab characters must not be used in indentation");
    }
  }

  /** Consumes one line break (LF, CR or CRLF). */
  readLineBreak(): void {
    const ch = this.peek();
    if (ch === "\n") this.position += 1;
    else if (ch === "\r") this.position += this.peek(1) === "\n" ? 2 : 1;
    else this.fail("a line break is expected");
    this.line += 1;
    this.lineStart = this.position;
    this.firstTabInLine = -1;
  }

  /**
   * Skips spaces, line breaks and comments; returns how many line breaks it crossed.
   * Fails when it crosses a line break onto a line indented less than `minIndent`.
   */
  skipSpaceAndComments(minIndent = ANY_INDENT): number {
    return this.skipSeparation("skip-comments", minIndent);
  }

  /** Skips spaces and line breaks but not comments, like skipSpaceAndComments. */
  skipSpace(minIndent = ANY_INDENT): number {
    return this.skipSeparation("keep-comments", minIndent);
  }

  /** Whether the cursor is at `---` or `...` followed by a space, line break or the end. */
  isAtDocumentSeparator(): boolean {
    const ch = this.peek();
    if (ch !== "-" && ch !== ".") return false;
    if (this.peek(1) !== ch || this.peek(2) !== ch) return false;
    const following = this.peek(DOCUMENT_MARKER_LENGTH);
    return following === END || isWhiteSpaceOrLineBreak(following);
  }

  /** Whether the cursor is at the start of a line and on a document separator. */
  isAtLineStartSeparator(): boolean {
    return this.position === this.lineStart && this.isAtDocumentSeparator();
  }

  /** Throws a YamlError at the cursor. */
  fail(reason: string): never {
    return this.failAt(this.position, reason);
  }

  /** Throws a YamlError at `position`. */
  failAt(position: number, reason: string): never {
    const end = Math.min(position, this.sourceLength);
    let line = 1;
    let lineStart = 0;
    for (let index = 0; index < end; index += 1) {
      const ch = this.input.charAt(index);
      if (ch === "\r" && this.input.charAt(index + 1) === "\n") continue;
      if (!isLineBreak(ch)) continue;
      line += 1;
      lineStart = index + 1;
    }
    throw new YamlError(reason, line, end - lineStart + 1);
  }

  private skipSeparation(comments: Comments, minIndent: number): number {
    let lineBreaks = 0;
    let ch = this.peek();
    while (ch !== END) {
      ch = this.skipWhiteSpace();
      if (comments === "skip-comments" && ch === "#" && this.isAfterSeparator()) {
        ch = this.skipToLineEnd();
      }
      if (!isLineBreak(ch)) break;
      this.readLineBreak();
      lineBreaks += 1;
      ch = this.readIndent();
    }
    const isDeficient = minIndent !== ANY_INDENT && lineBreaks !== 0 && this.lineIndent < minIndent;
    if (isDeficient && ch !== END) this.fail("deficient indentation");
    return lineBreaks;
  }

  // A `#` starts a comment only at the start of a line or after a space.
  private isAfterSeparator(): boolean {
    return this.position === this.lineStart || isWhiteSpace(this.peek(-1));
  }

  private skipWhiteSpace(): string {
    let ch = this.peek();
    while (isWhiteSpace(ch)) {
      if (ch === "\t" && this.firstTabInLine === -1) this.firstTabInLine = this.position;
      ch = this.advance();
    }
    return ch;
  }

  private skipToLineEnd(): string {
    let ch = this.peek();
    while (ch !== END && !isLineBreak(ch)) ch = this.advance();
    return ch;
  }

  private readIndent(): string {
    this.lineIndent = 0;
    let ch = this.peek();
    while (ch === " ") {
      this.lineIndent += 1;
      ch = this.advance();
    }
    return ch;
  }
}

function withFinalLineBreak(source: string): string {
  if (source === "" || isLineBreak(source.charAt(source.length - 1))) return source;
  return `${source}\n`;
}

function withoutByteOrderMark(source: string): string {
  return source.startsWith(BYTE_ORDER_MARK) ? source.slice(1) : source;
}
