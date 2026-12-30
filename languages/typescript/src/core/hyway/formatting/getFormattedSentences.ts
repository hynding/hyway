import type { HywayLine } from "./HywayLine.js";
import { getFormattedPairs } from "./getFormattedPairs.js";

const FIRST_WORD = /^[A-Z][a-z]*(?=\s|$)/;
const WORDS: ReadonlySet<string> = new Set([
  "let",
  "when",
  "otherwise",
  "give",
  "set",
  "add",
  "take",
  "remove",
  "draw",
  "emit",
  "do",
  "stop",
  "refuse",
  "each",
  "expect",
  "fill",
  "native",
  "where",
]);
const JOINT = /^And /;
/** The head of a value's fields on lines of their own: `emit move with:`. */
const PAIRS_HEAD = /\bwith:$/;
const EARLIER_PAIR = /^([a-z0-9 ]+):(?= |$)/;
const DRAWING = "draw ";
/** What fills the blanks of a picture, on a line under its drawing: `with high -> 2`. */
const BLANKS = "with ";

const getLowered = (text: string): string =>
  text.replace(FIRST_WORD, (word) => (WORDS.has(word.toLowerCase()) ? word.toLowerCase() : word));

const getPairLine = ({ text, inner }: HywayLine): HywayLine => ({
  text: getFormattedPairs(text.replace(EARLIER_PAIR, "$1 ->")),
  inner: inner.map(getPairLine),
});

/** What a drawing does: its blanks are pairs, and the rest is kept, since it may hold bare text. */
const getEndingLine = ({ text, inner }: HywayLine): HywayLine => ({
  text: text.startsWith(BLANKS) ? getFormattedPairs(text) : text,
  inner,
});

const getInner = (text: string, inner: readonly HywayLine[]): HywayLine[] => {
  if (text.startsWith(DRAWING)) return inner.map(getEndingLine);
  return PAIRS_HEAD.test(text) ? inner.map(getPairLine) : getFormattedSentences(inner);
};

/**
 * Sentences in the words `hyway format` writes: no `And` before one, its first word in
 * lowercase and `->` in its pairs, at every depth.
 */
export function getFormattedSentences(lines: readonly HywayLine[]): HywayLine[] {
  return lines.map(({ text, inner }) => {
    const lowered = getLowered(text.replace(JOINT, ""));
    return { text: getFormattedPairs(lowered), inner: getInner(lowered, inner) };
  });
}
