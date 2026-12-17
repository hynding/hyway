import { hasNonPrintable, isLineBreak, isWhiteSpace } from "./characters/index.js";
import { END } from "./constants/index.js";
import type { YamlCursor } from "./YamlCursor.js";

type Chomping = "clip" | "strip" | "keep";

interface BlockHeader {
  isFolded: boolean;
  chomping: Chomping;
  /** Indentation of the content when the header gives it, otherwise null to detect it. */
  textIndent: number | null;
}

/** A block scalar's text so far, and what the next line needs to know to join it. */
interface BlockText {
  text: string;
  textIndent: number;
  isIndentKnown: boolean;
  hasContent: boolean;
  emptyLines: number;
  isAfterMoreIndented: boolean;
}

/** Reads a `|` literal or `>` folded block scalar and returns its text, or null when none starts here. */
export function readBlockScalar(cursor: YamlCursor, nodeIndent: number): string | null {
  const indicator = cursor.peek();
  if (indicator !== "|" && indicator !== ">") return null;
  const header = readHeader(cursor, nodeIndent);
  return readContent(cursor, nodeIndent, header);
}

// Reads from the `|` or `>` indicator to the end of the header line.
function readHeader(cursor: YamlCursor, nodeIndent: number): BlockHeader {
  const header: BlockHeader = {
    isFolded: cursor.peek() === ">",
    chomping: "clip",
    textIndent: null,
  };
  let ch = cursor.advance();
  while (ch !== END) {
    if (ch === "+" || ch === "-") {
      if (header.chomping !== "clip") cursor.fail("repeat of a chomping mode identifier");
      header.chomping = ch === "+" ? "keep" : "strip";
    } else if (ch >= "0" && ch <= "9") {
      if (ch === "0") {
        cursor.fail("bad explicit indentation width of a block scalar; it cannot be less than one");
      }
      if (header.textIndent !== null) cursor.fail("repeat of an indentation width identifier");
      header.textIndent = nodeIndent + Number(ch) - 1;
    } else {
      break;
    }
    ch = cursor.advance();
  }
  skipHeaderComment(cursor);
  return header;
}

function skipHeaderComment(cursor: YamlCursor): void {
  let ch = cursor.peek();
  if (!isWhiteSpace(ch)) return;
  while (isWhiteSpace(ch)) ch = cursor.advance();
  if (ch !== "#") return;
  while (ch !== END && !isLineBreak(ch)) ch = cursor.advance();
}

function readContent(cursor: YamlCursor, nodeIndent: number, header: BlockHeader): string {
  const block: BlockText = {
    text: "",
    textIndent: header.textIndent ?? nodeIndent,
    isIndentKnown: header.textIndent !== null,
    hasContent: false,
    emptyLines: 0,
    isAfterMoreIndented: false,
  };
  let ch = cursor.peek();
  while (ch !== END) {
    cursor.readLineBreak();
    ch = readIndent(cursor, block);
    if (ch === END) break;
    if (isLineBreak(ch)) {
      block.emptyLines += 1;
      continue;
    }
    // A block scalar at the root may have no indentation; a document marker still ends it.
    if (cursor.lineIndent < block.textIndent || cursor.isAtLineStartSeparator()) break;
    appendLine(cursor, header, block);
    ch = cursor.peek();
  }
  return block.text + trailingLines(header.chomping, block);
}

// Reads the line's indentation; until the text's indentation is known, the deepest one sets it.
function readIndent(cursor: YamlCursor, block: BlockText): string {
  const ch = readLineIndent(cursor, block.isIndentKnown ? block.textIndent : Infinity);
  if (!block.isIndentKnown && cursor.lineIndent > block.textIndent) {
    block.textIndent = cursor.lineIndent;
  }
  return ch;
}

// Consumes up to `limit` spaces of indentation and returns the character after them.
function readLineIndent(cursor: YamlCursor, limit: number): string {
  cursor.lineIndent = 0;
  let ch = cursor.peek();
  while (cursor.lineIndent < limit && ch === " ") {
    cursor.lineIndent += 1;
    ch = cursor.advance();
  }
  return ch;
}

function appendLine(cursor: YamlCursor, header: BlockHeader, block: BlockText): void {
  const ch = cursor.peek();
  block.text += lineJoint(header, ch, block);
  if (header.isFolded) block.isAfterMoreIndented = isWhiteSpace(ch);
  block.hasContent = true;
  block.isIndentKnown = true;
  block.emptyLines = 0;
  block.text += readLine(cursor);
}

// What goes between the previous content line and this one: folded lines join with a space.
function lineJoint(header: BlockHeader, ch: string, block: BlockText): string {
  const { hasContent, emptyLines } = block;
  const breaks = hasContent ? 1 + emptyLines : emptyLines;
  if (!header.isFolded || isWhiteSpace(ch)) return "\n".repeat(breaks);
  if (block.isAfterMoreIndented) return "\n".repeat(emptyLines + 1);
  if (emptyLines === 0) return hasContent ? " " : "";
  return "\n".repeat(emptyLines);
}

function trailingLines(chomping: Chomping, block: BlockText): string {
  const { hasContent, emptyLines } = block;
  if (chomping === "keep") return "\n".repeat(hasContent ? 1 + emptyLines : emptyLines);
  if (chomping === "clip" && hasContent) return "\n";
  return "";
}

function readLine(cursor: YamlCursor): string {
  const start = cursor.position;
  let ch = cursor.peek();
  while (ch !== END && !isLineBreak(ch)) ch = cursor.advance();
  const text = cursor.input.slice(start, cursor.position);
  if (hasNonPrintable(text)) cursor.failAt(start, "the stream contains non-printable characters");
  return text;
}
