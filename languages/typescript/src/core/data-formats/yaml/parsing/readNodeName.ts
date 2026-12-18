import { isFlowIndicator, isWhiteSpaceOrLineBreak } from "./characters/index.js";
import { END } from "./constants/index.js";
import type { YamlCursor } from "./YamlCursor.js";

/**
 * Reads the name after an `&anchor` or `*alias` indicator, which the cursor is on.
 * `kind` names the node in the error when the name is empty.
 */
export function readNodeName(cursor: YamlCursor, kind: "anchor" | "alias"): string {
  const start = cursor.position + 1;
  let ch = cursor.advance();
  while (ch !== END && !isWhiteSpaceOrLineBreak(ch) && !isFlowIndicator(ch)) ch = cursor.advance();
  if (cursor.position === start) {
    cursor.fail(`name of an ${kind} node must contain at least one character`);
  }
  return cursor.input.slice(start, cursor.position);
}
