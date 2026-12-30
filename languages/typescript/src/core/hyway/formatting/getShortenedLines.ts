import { getCaptures } from "../parsing/getCaptures.js";
import { getIntroducedWords } from "./getIntroducedWords.js";
import type { HywayVocabulary } from "./HywayVocabulary.js";

const QUOTED = /"([a-z][a-z0-9 ]*)"( to\b)?/g;
/** A message or a pattern: the words in its quotes are its own. */
const HOLDS_TEXT = /\b(?:with|written) "[^"]*"$|\brefuse with "/;
/** The start of a run of numbers, `up to`, is what `up` before a `to` would be read as. */
const RUN_START = "up";
const TAKEN = /^(\s*(?:Then )?)take (.+) from ([a-z][a-z0-9 ]*?)( (?:when|unless) .+)?$/;

/** A line with `remove` for a `take` from one of `lists`, whose items it loses. */
const getWithRemove = (line: string, lists: readonly string[]): string => {
  const [start = "", item = "", list = "", guard = ""] = getCaptures(TAKEN, line) ?? [];
  return lists.includes(list) ? `${start}remove ${item} from ${list}${guard}` : line;
};

/** A line with `words` out of their quotes. */
const getWithBareWords = (line: string, words: readonly string[]): string => {
  if (HOLDS_TEXT.test(line)) return line;
  return line.replace(QUOTED, (whole, word: string, to: string | undefined) => {
    const isRun = word === RUN_START && to !== undefined;
    return words.includes(word) && !isRun ? `${word}${to ?? ""}` : whole;
  });
};

/**
 * Lines of one item's logic, or of the steps, with a choice word out of its quotes where no
 * name is the same and nothing in the game is a text, and `remove` for a `take` from a list.
 */
export function getShortenedLines(
  lines: readonly string[],
  vocabulary: HywayVocabulary,
): readonly string[] {
  const { names, options, lists, hasTexts } = vocabulary;
  const introduced = getIntroducedWords(lines);
  const ownLists = [...lists].filter((list) => !introduced.has(list));
  const words = [...vocabulary.words].filter(
    (word) => !hasTexts && ![names, options, introduced].some((taken) => taken.has(word)),
  );
  return lines.map((line) => getWithBareWords(getWithRemove(line, ownLists), words));
}
