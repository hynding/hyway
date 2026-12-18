import { getRequiredItem } from "../../../data-structures/arrays/getRequiredItem.js";
import { getRequiredItems } from "../../../data-structures/arrays/getRequiredItems.js";
import { isLineBreak, isWhiteSpace, isWhiteSpaceOrLineBreak } from "./characters/index.js";
import { END } from "./constants/index.js";
import type { Directives } from "./Directives.js";
import { isTagHandle } from "./isTagHandle.js";
import { isTagUri } from "./isTagUri.js";
import type { YamlCursor } from "./YamlCursor.js";

const YAML_VERSION = /^([0-9]+)\.([0-9]+)$/;
const SUPPORTED_MAJOR_VERSION = "1";

/** Reads the directives at the start of a document; unknown directives are skipped. */
export function readDirectives(cursor: YamlCursor): Directives {
  const directives: Directives = { count: 0, handles: new Map() };
  let hasVersion = false;
  while (!cursor.isAtEnd()) {
    cursor.skipSpaceAndComments();
    if (cursor.lineIndent > 0 || cursor.peek() !== "%") break;
    directives.count += 1;
    const [name, ...args] = readDirectiveWords(cursor);
    if (name === "") cursor.fail("directive name must not be less than one character in length");
    if (name === "YAML") {
      if (hasVersion) cursor.fail("duplication of %YAML directive");
      checkYamlVersion(cursor, args);
      hasVersion = true;
    }
    if (name === "TAG") addTagHandle(cursor, args, directives.handles);
  }
  return directives;
}

// The cursor is on `%`; reads the directive's name and arguments up to the end of its line.
function readDirectiveWords(cursor: YamlCursor): string[] {
  const words = [readWord(cursor, cursor.position + 1)];
  let ch = cursor.peek();
  while (ch !== END) {
    while (isWhiteSpace(ch)) ch = cursor.advance();
    if (ch === "#") {
      while (ch !== END && !isLineBreak(ch)) ch = cursor.advance();
      break;
    }
    if (isLineBreak(ch)) break;
    words.push(readWord(cursor, cursor.position));
    ch = cursor.peek();
  }
  if (ch !== END) cursor.readLineBreak();
  return words;
}

function readWord(cursor: YamlCursor, start: number): string {
  cursor.position = start;
  let ch = cursor.peek();
  while (ch !== END && !isWhiteSpaceOrLineBreak(ch)) ch = cursor.advance();
  return cursor.input.slice(start, cursor.position);
}

function checkYamlVersion(cursor: YamlCursor, args: readonly string[]): void {
  if (args.length !== 1) cursor.fail("YAML directive accepts exactly one argument");
  const match = YAML_VERSION.exec(getRequiredItem(args, 0));
  if (match === null) return cursor.fail("ill-formed argument of the YAML directive");
  if (match[1] !== SUPPORTED_MAJOR_VERSION) {
    cursor.fail("unacceptable YAML version of the document");
  }
}

function addTagHandle(
  cursor: YamlCursor,
  args: readonly string[],
  handles: Map<string, string>,
): void {
  if (args.length !== 2) cursor.fail("TAG directive accepts exactly two arguments");
  const [handle, prefix] = getRequiredItems(args, 0, 2);
  if (!isTagHandle(handle)) {
    cursor.fail("ill-formed tag handle (first argument) of the TAG directive");
  }
  if (handles.has(handle)) {
    cursor.fail(`there is a previously declared suffix for "${handle}" tag handle`);
  }
  if (!isTagUri(prefix)) {
    cursor.fail("ill-formed tag prefix (second argument) of the TAG directive");
  }
  try {
    handles.set(handle, decodeURIComponent(prefix));
  } catch {
    cursor.fail(`tag prefix is malformed: ${prefix}`);
  }
}
