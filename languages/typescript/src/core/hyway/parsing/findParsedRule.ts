import type { HywayRule } from "../HywayRule.js";
import { getCaptures } from "./getCaptures.js";
import { getParsedExpression } from "./getParsedExpression.js";

/**
 * `where _point_ is open when condition`, or `where _first_, _second_ are joined when
 * condition`: a rule that answers yes or no.
 */
const ANSWERING = /^where (_[^_]+_(?:, _[^_]+_)*) (?:is|are) (.+?) (when|unless) (.+)$/;
/** `where next node of _node_, _step_ is value`: a rule that gives a value. */
const GIVING = /^where (.+?) of (_[^_]+_(?:, _[^_]+_)*) is (.+)$/;
/** `where attempt is value`: a rule that is asked about nothing. */
const PLAIN = /^where ([^_]+?) is (.+)$/;
const NAME = /_([^_]+)_/g;

const getItems = (names: string): string[] =>
  Array.from(names.matchAll(NAME), ([, item = ""]) => item);

const findAnswering = (line: string): HywayRule | null => {
  const [names = "", name = "", word, condition = ""] = getCaptures(ANSWERING, line) ?? [];
  if (word !== "when" && word !== "unless") return null;
  return {
    kind: "rule",
    name,
    items: getItems(names),
    word,
    value: getParsedExpression(condition),
  };
};

const findGiving = (line: string): HywayRule | null => {
  const [name = "", names = "", value = ""] = getCaptures(GIVING, line) ?? [];
  if (name === "") return null;
  return {
    kind: "rule",
    name,
    items: getItems(names),
    word: null,
    value: getParsedExpression(value),
  };
};

const findPlain = (line: string): HywayRule | null => {
  const [name = "", value = ""] = getCaptures(PLAIN, line) ?? [];
  if (name === "") return null;
  return { kind: "rule", name, items: [], word: null, value: getParsedExpression(value) };
};

/** Reads a line under a call as the rule it hands to the call; null when it is not one. */
export function findParsedRule(line: string): HywayRule | null {
  return findAnswering(line) ?? findGiving(line) ?? findPlain(line);
}
