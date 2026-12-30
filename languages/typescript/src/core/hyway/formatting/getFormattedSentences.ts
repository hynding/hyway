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

const getLowered = (text: string): string =>
  text.replace(FIRST_WORD, (word) => (WORDS.has(word.toLowerCase()) ? word.toLowerCase() : word));

const getPairLine = ({ text, inner }: HywayLine): HywayLine => ({
  text: getFormattedPairs(text.replace(EARLIER_PAIR, "$1 ->")),
  inner: inner.map(getPairLine),
});

/**
 * Sentences in the words `hyway format` writes: no `And` before one, its first word in
 * lowercase and `->` in its pairs, at every depth.
 */
export function getFormattedSentences(lines: readonly HywayLine[]): HywayLine[] {
  return lines.map(({ text, inner }) => ({
    text: getFormattedPairs(getLowered(text.replace(JOINT, ""))),
    inner: PAIRS_HEAD.test(text) ? inner.map(getPairLine) : getFormattedSentences(inner),
  }));
}
