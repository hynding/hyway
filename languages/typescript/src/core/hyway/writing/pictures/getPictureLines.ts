import { getPlainCaptures } from "../../parsing/getPlainCaptures.js";
import { getFilledBlanks } from "./getFilledBlanks.js";
import type { PictureLine } from "./PictureLine.js";

type Blanks = Readonly<Record<string, string>>;

/** `each _x_, _y_ in 150 180, 190 230`: the lines under it once for each, with its values. */
const EACH = /^each (_[^_]+_(?:, _[^_]+_)*) in (.+)$/;
const NAME_MARK = /_/g;
const SEPARATOR = ", ";
const INDENT = /^\s*/;

const getIndent = (line: string): number => INDENT.exec(line)?.[0].length ?? 0;

/** The values each time round gives the names. */
const getRounds = (names: string, list: string): Blanks[] => {
  const phrases = names.replace(NAME_MARK, "").split(SEPARATOR);
  return list.split(SEPARATOR).map((round) => {
    const values = round.split(" ");
    if (values.length !== phrases.length) {
      throw new RangeError(`hyway cannot give "${round}" to "${names}" in a picture`);
    }
    return Object.fromEntries(phrases.map((phrase, index) => [phrase, values[index] ?? ""]));
  });
};

/**
 * The lines that draw a picture as a tree, by their indent, with `values` in their blanks and the
 * lines under an `each` written once for each of its values. Throws a RangeError for an `each` that
 * gives a name no value.
 */
export function getPictureLines(lines: readonly string[], values: Blanks): PictureLine[] {
  const [first] = lines;
  if (first === undefined) return [];
  const indent = getIndent(first);
  const next = lines.findIndex((line, index) => index > 0 && getIndent(line) <= indent);
  const end = next === -1 ? lines.length : next;
  const inner = lines.slice(1, end);
  const rest = getPictureLines(lines.slice(end), values);
  const text = getFilledBlanks(first.trim(), values);
  const [names = "", list = ""] = getPlainCaptures(EACH, text) ?? [];
  if (names === "") return [{ text, inner: getPictureLines(inner, values) }, ...rest];
  const rounds = getRounds(names, list);
  return [...rounds.flatMap((round) => getPictureLines(inner, { ...values, ...round })), ...rest];
}
