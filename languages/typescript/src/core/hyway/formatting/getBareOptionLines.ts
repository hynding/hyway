import { getParsedLogic } from "../parsing/getParsedLogic.js";
import { getIntroducedWords } from "./getIntroducedWords.js";
import type { HywayVocabulary } from "./HywayVocabulary.js";

const OPTIONS = "options";
/** A text in quotes, and what its braces hold. */
const TEXT = /("[^"]*")/;
const HELD = /\{[^}]*\}/g;

/** The options that nothing else the lines can see has a name or a field for. */
const getBareOptions = (
  lines: readonly string[],
  vocabulary: HywayVocabulary,
): readonly string[] => {
  const { names, words, options, fields, stateTypes } = vocabulary;
  const introduced = getIntroducedWords(lines);
  // The options an item is handed need not be those of the state, which a bare name reads.
  if (introduced.has(OPTIONS)) return [];
  const inputTypes = getParsedLogic(lines).inputs.map(({ type }) => type);
  const seen = [...stateTypes, ...inputTypes].filter((type) => type !== OPTIONS);
  return [...options].filter(
    (option) =>
      ![names, words, introduced].some((taken) => taken.has(option)) &&
      !seen.some((type) => fields.get(type)?.has(option) === true),
  );
};

/**
 * Lines of one item's logic with `width` for `width of options`, where nothing else has that
 * name or that field and the options are not an input. The words of a text are kept, but for
 * what its braces hold.
 */
export function getBareOptionLines(
  lines: readonly string[],
  vocabulary: HywayVocabulary,
): readonly string[] {
  const bare = getBareOptions(lines, vocabulary);
  if (bare.length === 0) return lines;
  // One option may end with the name of another: the longest is the one that is meant.
  const longestFirst = [...vocabulary.options].sort((one, other) => other.length - one.length);
  const read = new RegExp(`\\b(${longestFirst.join("|")}) of options\\b`, "g");
  const shorten = (part: string): string =>
    part.replace(read, (whole, field: string) => (bare.includes(field) ? field : whole));
  return lines.map((line) =>
    line
      .split(TEXT)
      .map((part) => (TEXT.test(part) ? part.replace(HELD, shorten) : shorten(part)))
      .join(""),
  );
}
