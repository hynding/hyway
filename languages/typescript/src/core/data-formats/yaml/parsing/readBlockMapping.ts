import type { JsonObject } from "../../json/JsonObject.js";
import type { JsonValue } from "../../json/JsonValue.js";
import { isWhiteSpace, isWhiteSpaceOrLineBreak } from "./characters/index.js";
import type { Composer } from "./Composer.js";
import { END } from "./constants/index.js";
import { IN_PLACE } from "./IN_PLACE.js";
import type { Node } from "./Node.js";
import { setMappingEntry } from "./setMappingEntry.js";

/** A block mapping being read: its entries so far and the key waiting for a value. */
interface BlockMapping {
  readonly composer: Composer;
  readonly mapping: JsonObject;
  key: JsonValue;
  keyPosition: number;
  /** Whether the pending key came after `?`, so its value may follow on a `:` line. */
  isAtExplicitKey: boolean;
  isDetected: boolean;
  canBeCompact: boolean;
}

/** How reading an implicit `key:` went: read, no node here (the mapping ends), or a node that is not a key. */
type ImplicitKey = { kind: "read" } | { kind: "missing" } | { kind: "not-a-key"; node: Node };

/**
 * A block mapping (`key: value`, `? key`) at `nodeIndent`, or null when there is none. When the
 * first node turns out not to be a key, that node is the result instead.
 */
export function readBlockMapping(
  composer: Composer,
  nodeIndent: number,
  flowIndent: number,
): Node | null {
  const { cursor } = composer;
  if (cursor.firstTabInLine !== -1) return null;
  const state: BlockMapping = {
    composer,
    mapping: {},
    key: null,
    keyPosition: cursor.position,
    isAtExplicitKey: false,
    isDetected: false,
    canBeCompact: false,
  };
  while (cursor.peek() !== END) {
    if (!state.isAtExplicitKey) cursor.failOnTabIndent();
    const line = cursor.line;
    if (isAtMappingIndicator(composer)) {
      readMappingIndicator(state);
    } else {
      const implicitKey = readImplicitKey(state, flowIndent, line);
      if (implicitKey.kind === "missing") break;
      if (implicitKey.kind === "not-a-key") return implicitKey.node;
    }
    readMappingValue(state, nodeIndent, line);
    if (cursor.lineIndent < nodeIndent) break;
  }
  if (state.isAtExplicitKey) flushKey(state, null);
  return state.isDetected ? { kind: "mapping", value: state.mapping } : null;
}

function isAtMappingIndicator({ cursor }: Composer): boolean {
  const ch = cursor.peek();
  return (ch === "?" || ch === ":") && isWhiteSpaceOrLineBreak(cursor.peek(1));
}

// `? ` starts an explicit key; `: ` starts the value of the explicit key, or of a null key.
function readMappingIndicator(state: BlockMapping): void {
  const { cursor } = state.composer;
  const isExplicitKey = cursor.peek() === "?";
  if (isExplicitKey && state.isAtExplicitKey) flushKey(state, null);
  if (isExplicitKey || !state.isAtExplicitKey) {
    // A `:` with no key before it maps a null key, as in js-yaml 5.
    state.key = null;
    state.keyPosition = cursor.position;
  }
  state.isAtExplicitKey = isExplicitKey;
  state.isDetected = true;
  state.canBeCompact = true;
  cursor.position += 1;
}

function readImplicitKey(state: BlockMapping, flowIndent: number, line: number): ImplicitKey {
  const { cursor } = state.composer;
  // A pending explicit key is reported at the implicit key's position, as in js-yaml.
  state.keyPosition = cursor.position;
  const keyNode = state.composer.compose(flowIndent, "flow-out", IN_PLACE);
  if (keyNode === null) return { kind: "missing" };
  if (cursor.line !== line) {
    if (state.isDetected) {
      cursor.fail("can not read a block mapping entry; a multiline key may not be an implicit key");
    }
    return { kind: "not-a-key", node: keyNode };
  }
  while (isWhiteSpace(cursor.peek())) cursor.advance();
  if (cursor.peek() !== ":") {
    if (state.isDetected) cursor.fail("can not read an implicit mapping pair; a colon is missed");
    return { kind: "not-a-key", node: keyNode };
  }
  if (!isWhiteSpaceOrLineBreak(cursor.advance())) {
    cursor.fail(
      "a whitespace character is expected after the key-value separator within a block mapping",
    );
  }
  if (state.isAtExplicitKey) flushKey(state, null);
  state.key = keyNode.value;
  state.isDetected = true;
  state.isAtExplicitKey = false;
  state.canBeCompact = false;
  return { kind: "read" };
}

// Reads the value on the key's line or indented below it: the value of the pending key, or
// the explicit key itself after `?`.
function readMappingValue(state: BlockMapping, nodeIndent: number, line: number): void {
  const { composer } = state;
  const { cursor } = composer;
  if (cursor.line === line || cursor.lineIndent > nodeIndent) {
    const valueNode = composer.compose(nodeIndent, "block-out", {
      canSeek: true,
      canBeCompact: state.canBeCompact,
    });
    if (!state.isAtExplicitKey) flushKey(state, valueNode?.value ?? null);
    else if (valueNode !== null) state.key = valueNode.value;
    cursor.skipSpaceAndComments();
  }
  if ((cursor.line === line || cursor.lineIndent > nodeIndent) && cursor.peek() !== END) {
    cursor.fail("bad indentation of a mapping entry");
  }
}

// Adds the pending key with `value` and clears it.
function flushKey(state: BlockMapping, value: JsonValue): void {
  setMappingEntry(state.composer.cursor, state.mapping, {
    key: state.key,
    value,
    keyPosition: state.keyPosition,
  });
  state.key = null;
}
