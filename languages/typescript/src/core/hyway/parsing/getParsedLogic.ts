import type { HywayItem } from "../HywayItem.js";
import { findParsedRefusal } from "./findParsedRefusal.js";
import { getCaptures } from "./getCaptures.js";
import { getParsedSentences } from "./getParsedSentences.js";

const INPUT = /^(?:Where|And) _([^_]+)_(?: is (.+))?$/;
const PROVIDING = /^Providing (.+)$/;
/** Under `Providing`: the type one language keeps what is provided in. */
const WRITTEN_AS = /^\s+In (\w+), written as (.+)$/;
const THEN = /^Then /;
const TYPE_MARK = "*";

/** The language and type of an `In language, written as type` line; nothing for another line. */
const getWrittenAs = (line: string): [string, string][] => {
  const [language = "", written = ""] = getCaptures(WRITTEN_AS, line) ?? [];
  return language === "" ? [] : [[language, written]];
};

/** The input a `Where` line gives, whose type is its name's own unless said; none for another line. */
const getInput = (line: string): HywayItem["inputs"] => {
  const [name = "", type = ""] = getCaptures(INPUT, line) ?? [];
  return name === "" ? [] : [{ name, type: (type === "" ? name : type).replaceAll(TYPE_MARK, "") }];
};

/** Whether a line stands before an item's sentences: what it takes, provides or refuses. */
const isOpening = (line: string): boolean =>
  INPUT.test(line) || PROVIDING.test(line) || findParsedRefusal(line) !== null;

/**
 * Reads an item's `Where`, `Providing`, `But refuses` and `Then` lines, and the `In language,
 * written as type` lines under `Providing`; an input with no type takes its name's. What the
 * item refuses comes before its other sentences.
 */
export function getParsedLogic(
  lines: readonly string[],
): Pick<HywayItem, "inputs" | "provides" | "providedAs" | "sentences"> {
  const said = lines.filter((line) => !WRITTEN_AS.test(line));
  const start = said.findIndex((line) => !isOpening(line));
  const opening = start < 0 ? said : said.slice(0, start);
  const logic = start < 0 ? [] : said.slice(start).map((line) => line.replace(THEN, ""));
  const [provides = null] = opening.flatMap((line) => getCaptures(PROVIDING, line) ?? []);
  return {
    inputs: opening.flatMap(getInput),
    provides: provides?.replaceAll(TYPE_MARK, "") ?? null,
    providedAs: Object.fromEntries(lines.flatMap(getWrittenAs)),
    sentences: [
      ...opening.flatMap((line) => findParsedRefusal(line) ?? []),
      ...getParsedSentences(logic),
    ],
  };
}
