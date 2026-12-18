import type { JsonArray } from "../../json/JsonArray.js";
import type { JsonValue } from "../../json/JsonValue.js";
import { isWhiteSpaceOrLineBreak } from "./characters/index.js";
import type { Composer } from "./Composer.js";
import { END } from "./constants/index.js";
import { IN_PLACE } from "./IN_PLACE.js";
import type { Node } from "./Node.js";

/** A block sequence (`- item` lines) at `nodeIndent`, or null when there is none here. */
export function readBlockSequence(composer: Composer, nodeIndent: number): Node | null {
  const { cursor } = composer;
  if (cursor.firstTabInLine !== -1) return null;
  const items: JsonArray = [];
  while (cursor.peek() !== END) {
    cursor.failOnTabIndent();
    if (cursor.peek() !== "-" || !isWhiteSpaceOrLineBreak(cursor.peek(1))) break;
    cursor.advance();
    // An item on a line no deeper than the sequence is null; js-yaml then reads on without
    // checking the indentation.
    if (cursor.skipSpaceAndComments() > 0 && cursor.lineIndent <= nodeIndent) {
      items.push(null);
      continue;
    }
    items.push(readSequenceItem(composer, nodeIndent));
    if (cursor.lineIndent < nodeIndent) break;
  }
  return items.length > 0 ? { kind: "sequence", value: items } : null;
}

function readSequenceItem(composer: Composer, nodeIndent: number): JsonValue {
  const { cursor } = composer;
  const line = cursor.line;
  const value = composer.compose(nodeIndent, "block-in", IN_PLACE)?.value ?? null;
  cursor.skipSpaceAndComments();
  if ((cursor.line === line || cursor.lineIndent > nodeIndent) && cursor.peek() !== END) {
    cursor.fail("bad indentation of a sequence entry");
  }
  return value;
}
