import type { HywayExpression } from "../HywayExpression.js";
import { getAndTerms } from "./getAndTerms.js";
import { findGrouped } from "./findGrouped.js";
import { getCaptures } from "./getCaptures.js";
import { getComparisonSides } from "./getComparisonSides.js";
import { getMasked } from "./getMasked.js";
import { getParsedPairs } from "./getParsedPairs.js";
import { getParts } from "./getParts.js";
import { getTextParts } from "./getTextParts.js";

type Find = (text: string) => HywayExpression | null;
type MathOperator = Extract<HywayExpression, { kind: "math" }>["operator"];

const TEXT = /^"([^"]*)"$/;
const CHOOSE = /^(.+) when (.+), otherwise (.+)$/;
const EACH = /^each _([^_]+)_ in (.+?) as (.+)$/;
const CARRIED = /^((?:(?! of ).)+) of each ([^_]+?) in (.+)$/;
const FIRST_EVENT = /^first (?!of )([^_,]+?) in (.+)$/;
const PLACES = /^(.+) to (\d+) places?$/;
const NEAREST = /^nearest whole of (.+)$/;
const THOSE = /^those _([^_]+)_ in (.+?) where (.+)$/;
const SEARCH = /^(any|every) _([^_]+)_ in (.+?) where (.+)$/;
const SEARCH_START = /\b(?:any|every) _/;
const MAKE = /^an? (.+?) with (.+)$/;
/** `phrase of a type with pairs`: the new value is what the phrase takes. */
const HANDED = /^((?:(?! of | with ).)+) of (an? .+? with .+)$/;
const WITH = /^(.+?) with (.+)$/;
const WITHOUT = /^(.+) without its (first|last)$/;
const PLAYING = /^length of (.+) in ([^_"]+)$/;
const PICK = /^(smaller|larger) of (.+) and (.+)$/;
const NUMBER = /^-?\d+(\.\d+)?$/;
const NEGATION = /^-(\S.*)$/;
const NONE = /^no (.+)$/;
const OR = / or /g;
const NOT = "not ";
const FOLLOWED_BY = " followed by ";
const UP_TO = " up to ";
const OF = " of ";
const COMMA = ", ";
const COMMAS = /, /g;
/** The phrases that take one list, so that a comma after them is that of the call which gives it. */
const LIST_PARTS: ReadonlySet<string> = new Set(["first", "last", "length"]);
/** The operators of one binding strength; the last one in a text is worked out last. */
const SUMS: readonly MathOperator[] = ["+", "-"];
const PRODUCTS: readonly MathOperator[] = ["*", "/", "divided down by", "modulo"];

/** The two sides of `text` around the first `word`, or null when it has none. */
const getSides = (text: string, word: string): [string, string] | null => {
  const at = getMasked(text).indexOf(word);
  return at < 0 ? null : [text.slice(0, at), text.slice(at + word.length)];
};

/** Reads `"a text"`, whose braces hold expressions; null when `text` is not one. */
const findText: Find = (text) => {
  const [words] = getCaptures(TEXT, text) ?? [];
  if (words === undefined) return null;
  return { kind: "text", parts: getTextParts(words, getParsedExpression) };
};

/** Reads `a when c, otherwise b`; null when `text` is not one of two values. */
const findChoice: Find = (text) => {
  const [chosen = "", condition = "", otherwise = ""] = getCaptures(CHOOSE, text) ?? [];
  if (chosen === "") return null;
  return {
    kind: "choose",
    condition: getParsedExpression(condition),
    chosen: getParsedExpression(chosen),
    otherwise: getParsedExpression(otherwise),
  };
};

/** Reads `those _name_ in list where condition`; null when `text` is not one. */
const findThose: Find = (text) => {
  const [name = "", list = "", condition = ""] = getCaptures(THOSE, text) ?? [];
  if (name === "") return null;
  return {
    kind: "those",
    name,
    list: getParsedExpression(list),
    condition: getParsedExpression(condition),
  };
};

/** Reads `any _name_ in list where condition`, or `every`; null when `text` is neither. */
const findSearch: Find = (text) => {
  const [quantity, name = "", list = "", condition = ""] = getCaptures(SEARCH, text) ?? [];
  if (quantity !== "any" && quantity !== "every") return null;
  return {
    kind: "search",
    quantity,
    name,
    list: getParsedExpression(list),
    condition: getParsedExpression(condition),
  };
};

/** Reads `each _name_ in list as value`; null when `text` is not one. */
const findEach: Find = (text) => {
  const [name = "", list = "", value = ""] = getCaptures(EACH, text) ?? [];
  if (name === "") return null;
  return { kind: "each", name, list: getParsedExpression(list), value: getParsedExpression(value) };
};

/** Reads `field of each event in list`; null when `text` is not one. */
const findCarried: Find = (text) => {
  const [field = "", event = "", list = ""] = getCaptures(CARRIED, text) ?? [];
  return field === "" ? null : { kind: "carried", field, event, list: getParsedExpression(list) };
};

/** Reads `first event in list`; null when `text` is not one. */
const findFirstEvent: Find = (text) => {
  const [event = "", list = ""] = getCaptures(FIRST_EVENT, text) ?? [];
  return event === "" ? null : { kind: "found", event, list: getParsedExpression(list) };
};

/** Reads `a type with pairs` and a call handed one; null when `text` is neither. */
const findMadeValue: Find = (text) => {
  const [type = "", pairs = ""] = getCaptures(MAKE, text) ?? [];
  if (type !== "") return { kind: "make", type, pairs: getParsedPairs(pairs) };
  const [phrase = "", made = ""] = getCaptures(HANDED, text) ?? [];
  if (phrase === "") return null;
  return { kind: "call", phrase, inputs: [getParsedExpression(made)], rules: [] };
};

/**
 * Reads `value with pairs`, a value with some of its fields changed; null when `text` is not
 * one, or compares something with one (`piece is a grid point with x, y`).
 */
const findChangedValue: Find = (text) => {
  const [value = "", pairs = ""] = getCaptures(WITH, text) ?? [];
  if (value === "" || getComparisonSides(value) !== null) return null;
  return {
    kind: "with",
    value: getParsedExpression(value),
    pairs: getParsedPairs(pairs),
  };
};

/** Reads `is`, `is not`, `has` and the orders (`<`); null when `text` is none of them. */
const findComparison: Find = (text) => {
  const sides = getComparisonSides(text);
  if (sides === null) return null;
  const left = getParsedExpression(sides.left);
  const right = getParsedExpression(sides.right);
  switch (sides.comparator) {
    case "is":
      return { kind: "is", left, right };
    case "is not":
      return { kind: "not", value: { kind: "is", left, right } };
    case "has":
      return { kind: "has", list: left, item: right };
    case "<":
    case "<=":
    case ">":
    case ">=":
    case "is about":
      return { kind: "compare", operator: sides.comparator, left, right };
  }
};

/**
 * The parts `split` makes of a condition. An `any` or `every` runs to the end of the text, so
 * what joins the conditions after its `where` parts nothing.
 */
const getTerms = (text: string, split: (text: string) => string[]): string[] => {
  const start = SEARCH_START.exec(getMasked(text))?.index ?? text.length;
  const terms = split(text.slice(0, start));
  return [...terms.slice(0, -1), `${terms.at(-1) ?? ""}${text.slice(start)}`];
};

/** Reads `or`, `and`, `not` and the comparisons, in that order; null when `text` is none of them. */
const findCondition: Find = (text) => {
  const choices = getTerms(text, (whole) => getParts(whole, OR));
  if (choices.length > 1) return { kind: "or", terms: choices.map(getParsedExpression) };
  const terms = getTerms(text, getAndTerms);
  if (terms.length > 1) return { kind: "and", terms: terms.map(getParsedExpression) };
  if (text.startsWith(NOT)) {
    return { kind: "not", value: getParsedExpression(text.slice(NOT.length)) };
  }
  return findComparison(text);
};

/** Reads the list forms `followed by` and `without its`; null when `text` is neither. */
const findListForm: Find = (text) => {
  const [first, rest] = getSides(text, FOLLOWED_BY) ?? [];
  if (first !== undefined && rest !== undefined) {
    return { kind: "followed", first: getParsedExpression(first), rest: getParsedExpression(rest) };
  }
  const [list = "", end = ""] = getCaptures(WITHOUT, text) ?? [];
  if (end !== "first" && end !== "last") return null;
  return { kind: "without", list: getParsedExpression(list), end };
};

const getCall = (phrase: string, inputs: string): HywayExpression => ({
  kind: "call",
  phrase,
  inputs: getParts(inputs, COMMAS).map(getParsedExpression),
  rules: [],
});

/** Reads `smaller of a and b` and `larger of a and b`; null when `text` is neither. */
const findPick: Find = (text) => {
  const [end = "", left = "", right = ""] = getCaptures(PICK, text) ?? [];
  if (end !== "smaller" && end !== "larger") return null;
  return { kind: "pick", end, left: getParsedExpression(left), right: getParsedExpression(right) };
};

/** Reads `value to 2 places`, or `to 1 place`, and `nearest whole of value`; null when `text` is neither. */
const findRounded: Find = (text) => {
  const [value, places = ""] = getCaptures(PLACES, text) ?? [];
  if (value !== undefined) return { kind: "places", value: getParsedExpression(value), places };
  const [whole] = getCaptures(NEAREST, text) ?? [];
  return whole === undefined ? null : { kind: "nearest", value: getParsedExpression(whole) };
};

/**
 * Reads the last of `operators` in the first `length` characters of `text`, with what stands on
 * each side of it; null when it has none there.
 */
const findMath = (
  text: string,
  operators: readonly MathOperator[],
  length = text.length,
): HywayExpression | null => {
  const searched = getMasked(text).slice(0, length);
  const places = operators.map((operator) => ({
    operator,
    at: searched.lastIndexOf(` ${operator} `),
  }));
  const last = places.reduce((latest, place) => (place.at > latest.at ? place : latest));
  if (last.at < 0) return null;
  return {
    kind: "math",
    operator: last.operator,
    left: getParsedExpression(text.slice(0, last.at)),
    right: getParsedExpression(text.slice(last.at + last.operator.length + 2)),
  };
};

/**
 * Reads the forms that run to the end of their text: `smaller of a and b`, and a call with
 * several inputs, whose commas are its own. Such a call may end a sum or a product, whose operator
 * then stands before its phrase. Null when `text` is neither.
 */
const findLongForm: Find = (text) => {
  const pick = findPick(text);
  if (pick !== null) return pick;
  const [phrase = "", inputs = ""] = getSides(text, OF) ?? [];
  if (!getMasked(inputs).includes(COMMA)) return null;
  if (LIST_PARTS.has(phrase)) {
    return { kind: "call", phrase, inputs: [getParsedExpression(inputs)], rules: [] };
  }
  const { length } = phrase;
  return (
    findMath(text, SUMS, length) ?? findMath(text, PRODUCTS, length) ?? getCall(phrase, inputs)
  );
};

/** Reads `a up to b`, then sums, then products; null when `text` is none of them. */
const findNumberForm: Find = (text) => {
  const [from, to] = getSides(text, UP_TO) ?? [];
  if (from !== undefined && to !== undefined) {
    return { kind: "range", from: getParsedExpression(from), to: getParsedExpression(to) };
  }
  return findMath(text, SUMS) ?? findMath(text, PRODUCTS);
};

/** Reads a number, a negation and an empty list; null when `text` is none of them. */
const findPlainValue: Find = (text) => {
  if (NUMBER.test(text)) return { kind: "number", text };
  const [negated = ""] = getCaptures(NEGATION, text) ?? [];
  if (negated !== "") return { kind: "negate", value: getParsedExpression(negated) };
  const [plural = ""] = getCaptures(NONE, text) ?? [];
  return plural === "" ? null : { kind: "none", plural };
};

/** Reads `length of pose in picture`; null when `text` is not one. */
const findPlaying: Find = (text) => {
  const [pose = "", picture = ""] = getCaptures(PLAYING, text) ?? [];
  return pose === "" ? null : { kind: "playing", pose: getParsedExpression(pose), picture };
};

/** The forms an expression may take, loosest first: the first that reads a text is its reading. */
const FORMS: readonly Find[] = [
  findText,
  findChoice,
  findThose,
  findSearch,
  findEach,
  findMadeValue,
  findChangedValue,
  findCondition,
  findListForm,
  findCarried,
  findFirstEvent,
  findRounded,
  findLongForm,
  findNumberForm,
  findPlainValue,
  findPlaying,
];

/**
 * Reads an expression. A text in quotes is one whatever it says. What stands in parentheses is
 * read on its own, and the text around it as though it were one word there. `when ..., otherwise` binds loosest, then `those ... where`,
 * `any ... where`, `every ... where`, `each ... as` and `a type with`, then `value with`, then `or`, `and` and `not`, then the
 * comparisons, then `followed by` and `without its`, then `of each ... in` and `first ... in`, then
 * `to ... places` and `nearest whole of`, then a call with several inputs and `smaller of`, then `up to`, sums, products and a negation, then
 * `length of ... in`, and tightest a call's or a field's `of`.
 */
export function getParsedExpression(text: string): HywayExpression {
  const grouped = findGrouped(text);
  if (grouped !== null) return getParsedExpression(grouped);
  const form = FORMS.reduce<HywayExpression | null>((found, find) => found ?? find(text), null);
  if (form !== null) return form;
  const sides = getSides(text, OF);
  return sides === null ? { kind: "name", name: text.trim() } : getCall(...sides);
}
