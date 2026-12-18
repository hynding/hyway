import {
  hasNonPrintable,
  isFlowIndicator,
  isLineBreak,
  isWhiteSpace,
  isWhiteSpaceOrLineBreak,
} from "./characters/index.js";
import { END } from "./constants/index.js";
import { foldedLines } from "./foldedLines.js";
import type { PlainContext } from "./PlainContext.js";
import type { YamlCursor } from "./YamlCursor.js";

const PLAIN_FORBIDDEN_FIRST = new Set(["#", "&", "*", "!", "|", ">", "'", '"', "%", "@", "`"]);

/** A plain scalar's text so far, the span not yet added to it, and the line a fold started on. */
interface PlainText {
  text: string;
  captureStart: number;
  captureEnd: number;
  /** The line of the first line break not yet folded into the text, or -1. */
  pendingLine: number;
}

/**
 * Reads an unquoted scalar, folding its lines, and returns its text, or null when none starts here.
 * Continuation lines must be indented more than `nodeIndent`.
 */
export function readPlainScalar(
  cursor: YamlCursor,
  nodeIndent: number,
  context: PlainContext,
): string | null {
  if (!canStartPlain(cursor, context)) return null;
  const plain: PlainText = {
    text: "",
    captureStart: cursor.position,
    captureEnd: cursor.position,
    pendingLine: -1,
  };
  let ch = cursor.peek();
  while (ch !== END && !endsPlain(cursor, context)) {
    if (isLineBreak(ch)) {
      if (!readLineFold(cursor, nodeIndent, plain)) break;
    } else {
      readCharacter(cursor, plain, ch);
    }
    ch = cursor.peek();
  }
  plain.text += capture(cursor, plain.captureStart, plain.captureEnd);
  return plain.text === "" ? null : plain.text;
}

function canStartPlain(cursor: YamlCursor, context: PlainContext): boolean {
  const ch = cursor.peek();
  if (isWhiteSpaceOrLineBreak(ch) || isFlowIndicator(ch) || PLAIN_FORBIDDEN_FIRST.has(ch)) {
    return false;
  }
  if (ch !== "?" && ch !== "-") return true;
  const following = cursor.peek(1);
  return !(
    isWhiteSpaceOrLineBreak(following) ||
    (context === "flow" && isFlowIndicator(following))
  );
}

function endsPlain(cursor: YamlCursor, context: PlainContext): boolean {
  const ch = cursor.peek();
  if (ch === ":") {
    const following = cursor.peek(1);
    return isWhiteSpaceOrLineBreak(following) || (context === "flow" && isFlowIndicator(following));
  }
  if (ch === "#") return isWhiteSpaceOrLineBreak(cursor.peek(-1));
  return cursor.isAtLineStartSeparator() || (context === "flow" && isFlowIndicator(ch));
}

// Skips the line breaks at the cursor and reports whether the scalar goes on after them. When
// it does not, the cursor goes back to the end of the text; the tab seen on the skipped lines
// stays recorded, as in js-yaml.
function readLineFold(cursor: YamlCursor, nodeIndent: number, plain: PlainText): boolean {
  const saved = cursor.save();
  cursor.skipSpace();
  if (cursor.lineIndent >= nodeIndent) {
    if (plain.pendingLine === -1) plain.pendingLine = saved.line;
    return true;
  }
  cursor.restore({ ...saved, position: plain.captureEnd, firstTabInLine: cursor.firstTabInLine });
  return false;
}

function readCharacter(cursor: YamlCursor, plain: PlainText, ch: string): void {
  if (plain.pendingLine !== -1) {
    plain.text +=
      capture(cursor, plain.captureStart, plain.captureEnd) +
      foldedLines(cursor.line - plain.pendingLine);
    plain.captureStart = cursor.position;
    plain.captureEnd = cursor.position;
    plain.pendingLine = -1;
  }
  if (!isWhiteSpace(ch)) plain.captureEnd = cursor.position + 1;
  cursor.advance();
}

function capture(cursor: YamlCursor, start: number, end: number): string {
  const text = cursor.input.slice(start, end);
  if (hasNonPrintable(text)) cursor.failAt(start, "the stream contains non-printable characters");
  return text;
}
