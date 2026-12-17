// How js-yaml's presenter picks a string's style: plain when that reads back as the same
// string, block styles for multi-line or long text, quotes otherwise.
import { UNLIMITED_YAML_LINE_WIDTH } from "../constants/index.js";
import { canBePlainKey } from "./canBePlainKey.js";
import { canBePlainValue } from "./canBePlainValue.js";
import { getContentShift } from "./getContentShift.js";
import { getFoldWidth } from "./getFoldWidth.js";
import { getParentShift } from "./getParentShift.js";
import { isImplicitScalar } from "./isImplicitScalar.js";
import type { ScalarLayout } from "./ScalarLayout.js";
import type { ScalarStyle } from "./ScalarStyle.js";
import { startsWithDocumentMarker } from "./startsWithDocumentMarker.js";

const INVISIBLE = /[\t\x7F-\xA0\u{2028}\u{2029}\u{FEFF}\u{FFFE}\u{FFFF}]/u;
const WHITESPACE_ONLY = /^\s+$/;
const JSON_ONE_LINE = /^[\t\x20-\u{D7FF}\u{E000}-\u{FFFF}\u{10000}-\u{10FFFF}]*$/u;
const JSON_MULTI_LINE = /^(?:[\t\x20-\u{D7FF}\u{E000}-\u{FFFF}\u{10000}-\u{10FFFF}]|\n)*$/u;
const SPACE_AROUND_BREAK = /[ \t]\n|\n[ \t]/;
const BLOCK_CONTENT =
  /^(?:(?![\n\r\u{FEFF}])[\t\n\r\x20-\x7E\x85\xA0-\u{D7FF}\u{E000}-\u{FFFD}\u{10000}-\u{10FFFF}]|\n)*$/u;
const LEADING_SPACE = /^\n* /;
const FOLD_POINT = / [^ \t]/;
const MAX_INDENT_INDICATOR = 9;

/** The style a string is written in. */
export function getScalarStyle(layout: ScalarLayout): ScalarStyle {
  const { text } = layout;
  if (INVISIBLE.test(text) || WHITESPACE_ONLY.test(text)) return "double-quoted";
  const style = layout.isKey ? "plain" : getLongOrMultilineStyle(layout);
  if (style !== "plain" || canBePlain(layout)) return style;
  return canBeSingleQuoted(layout) ? "single-quoted" : "double-quoted";
}

// A block style for long or multi-line text, quotes for multi-line text no block can hold.
function getLongOrMultilineStyle(layout: ScalarLayout): ScalarStyle {
  const isMultiline = layout.text.includes("\n");
  if (!canBeBlock(layout)) return isMultiline ? "double-quoted" : "plain";
  const isFolded = layout.lineWidth !== UNLIMITED_YAML_LINE_WIDTH && hasFoldableLine(layout);
  if (!isFolded && !isMultiline) return "plain";
  if (layout.level === 0 && LEADING_SPACE.test(layout.text)) return "double-quoted";
  return isFolded ? "folded" : "literal";
}

function hasFoldableLine(layout: ScalarLayout): boolean {
  const width = getFoldWidth(layout);
  return layout.text
    .split("\n")
    .some((line) => line.length > width && !line.startsWith(" ") && FOLD_POINT.test(line));
}

function canBePlain(layout: ScalarLayout): boolean {
  const { text } = layout;
  if (text !== "" && !(layout.isKey ? canBePlainKey(text) : canBePlainValue(text))) return false;
  if (getFirstLineShift(layout) === 0 && startsWithDocumentMarker(text)) return false;
  return !isImplicitScalar(text) && text !== "=";
}

function getFirstLineShift(layout: ScalarLayout): number {
  if (layout.isKey) return layout.indent * (layout.level - 1);
  return layout.level === 0 ? 0 : layout.indent * layout.level;
}

function canBeSingleQuoted(layout: ScalarLayout): boolean {
  const pattern = layout.isKey ? JSON_ONE_LINE : JSON_MULTI_LINE;
  return pattern.test(layout.text) && !SPACE_AROUND_BREAK.test(layout.text);
}

function canBeBlock(layout: ScalarLayout): boolean {
  if (!BLOCK_CONTENT.test(layout.text)) return false;
  const contentIndent = getContentShift(layout) - getParentShift(layout);
  return !(contentIndent > MAX_INDENT_INDICATOR && LEADING_SPACE.test(layout.text));
}
