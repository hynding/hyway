import { getFoldedText } from "./getFoldedText.js";
import { getContentShift } from "./getContentShift.js";
import { getFoldWidth } from "./getFoldWidth.js";
import { getParentShift } from "./getParentShift.js";
import { getScalarStyle } from "./getScalarStyle.js";
import type { ScalarLayout } from "./ScalarLayout.js";

const CHARACTERS_TO_ESCAPE =
  // eslint-disable-next-line no-control-regex -- a double-quoted scalar escapes every control character
  /["\\\x00-\x1F\x7F-\xA0\u{2028}\u{2029}\uD800-\uDFFF\u{FEFF}\u{FFFE}\u{FFFF}]/gu;
const NAMED_ESCAPES: Readonly<Record<string, string>> = {
  "\0": "\\0",
  "\x07": "\\a",
  "\b": "\\b",
  "\t": "\\t",
  "\n": "\\n",
  "\v": "\\v",
  "\f": "\\f",
  "\r": "\\r",
  "\x1B": "\\e",
  '"': '\\"',
  "\\": "\\\\",
  "\x85": "\\N",
  "\xA0": "\\_",
  "\u{2028}": "\\L",
  "\u{2029}": "\\P",
};
const MAX_BYTE = 0xff;
const HEX_RADIX = 16;
const BYTE_DIGITS = 2;
const UNIT_DIGITS = 4;
const LEADING_SPACE = /^\n* /;

/** A string written as YAML, quoted or as a block when it has to be. */
export function getScalarText(layout: ScalarLayout): string {
  const style = getScalarStyle(layout);
  if (style === "plain") return layout.text;
  if (style === "single-quoted") return `'${layout.text.replace(/'/g, "''")}'`;
  if (style === "double-quoted") return `"${layout.text.replace(CHARACTERS_TO_ESCAPE, getEscape)}"`;
  const content =
    style === "folded" ? getFoldedText(layout.text, getFoldWidth(layout)) : layout.text;
  const indicator = style === "folded" ? ">" : "|";
  return (
    indicator +
    getBlockHeader(layout) +
    withoutFinalLineBreak(getIndentedText(content, getContentShift(layout)))
  );
}

function getEscape(character: string): string {
  const named = NAMED_ESCAPES[character];
  if (named !== undefined) return named;
  const code = character.charCodeAt(0);
  const hex = code.toString(HEX_RADIX).toUpperCase();
  if (code <= MAX_BYTE) return `\\x${hex.padStart(BYTE_DIGITS, "0")}`;
  return `\\u${hex.padStart(UNIT_DIGITS, "0")}`;
}

// An indentation indicator when the text starts with spaces, then the chomping indicator.
function getBlockHeader(layout: ScalarLayout): string {
  const { text } = layout;
  const indentIndicator = LEADING_SPACE.test(text)
    ? String(getContentShift(layout) - getParentShift(layout))
    : "";
  return `${indentIndicator}${getChomping(text)}\n`;
}

function getChomping(text: string): string {
  if (!text.endsWith("\n")) return "-";
  return text === "\n" || text.endsWith("\n\n") ? "+" : "";
}

function getIndentedText(text: string, spaces: number): string {
  const indent = " ".repeat(spaces);
  return text
    .split(/(?<=\n)/)
    .map((line) => (line === "" || line === "\n" ? line : indent + line))
    .join("");
}

function withoutFinalLineBreak(text: string): string {
  return text.endsWith("\n") ? text.slice(0, -1) : text;
}
