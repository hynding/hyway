import type { HywayExpression } from "../HywayExpression.js";
import { getCaptures } from "./getCaptures.js";

type Find = (text: string) => HywayExpression | null;
type MathOperator = Extract<HywayExpression, { kind: "math" }>["operator"];

const CHOOSE = /^(.+) when (.+), otherwise (.+)$/;
const EACH = /^each _([^_]+)_ in (.+?) as (.+)$/;
const MAKE = /^an? (.+?) with (.+)$/;
const PAIR = /^(.+?) -> (.+)$/;
const WITHOUT = /^(.+) without its (first|last)$/;
const PICK = /^(smaller|larger) of (.+) and (.+)$/;
const NUMBER = /^-?\d+(\.\d+)?$/;
const NEGATION = /^-(\S.*)$/;
const NONE = /^no (.+)$/;
const OR = " or ";
const IS = " is ";
const HAS = " has ";
const FOLLOWED_BY = " followed by ";
const UP_TO = " up to ";
const OF = " of ";
const SEPARATOR = ", ";
/** The operators of one binding strength; the last one in a text is worked out last. */
const SUMS: readonly MathOperator[] = ["+", "-"];
const PRODUCTS: readonly MathOperator[] = ["*", "/", "divided down by", "modulo"];

/** The two sides of `text` around the first `word`, or null when it has none. */
const getSides = (text: string, word: string): [string, string] | null => {
  const at = text.indexOf(word);
  return at < 0 ? null : [text.slice(0, at), text.slice(at + word.length)];
};

/** One `name -> value` of a new value, or a bare name that is its own value. */
const getPair = (text: string): { name: string; value: HywayExpression } => {
  const [name = text, value = text] = getCaptures(PAIR, text) ?? [];
  return { name, value: getParsedExpression(value) };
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

/** Reads `each _name_ in list as value` and `a type with pairs`; null when `text` is neither. */
const findMadeValue: Find = (text) => {
  const [name = "", list = "", value = ""] = getCaptures(EACH, text) ?? [];
  if (name !== "") {
    return {
      kind: "each",
      name,
      list: getParsedExpression(list),
      value: getParsedExpression(value),
    };
  }
  const [type = "", pairs = ""] = getCaptures(MAKE, text) ?? [];
  return type === "" ? null : { kind: "make", type, pairs: pairs.split(SEPARATOR).map(getPair) };
};

/** Reads `or`, `is` and `has`; null when `text` is none of them. */
const findCondition: Find = (text) => {
  const terms = text.split(OR);
  if (terms.length > 1) return { kind: "or", terms: terms.map(getParsedExpression) };
  const [left, right] = getSides(text, IS) ?? [];
  if (left !== undefined && right !== undefined) {
    return { kind: "is", left: getParsedExpression(left), right: getParsedExpression(right) };
  }
  const [list, item] = getSides(text, HAS) ?? [];
  if (list === undefined || item === undefined) return null;
  return { kind: "has", list: getParsedExpression(list), item: getParsedExpression(item) };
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
  inputs: inputs.split(SEPARATOR).map(getParsedExpression),
  rules: [],
});

/** Reads `smaller of a and b` and `larger of a and b`; null when `text` is neither. */
const findPick: Find = (text) => {
  const [end = "", left = "", right = ""] = getCaptures(PICK, text) ?? [];
  if (end !== "smaller" && end !== "larger") return null;
  return { kind: "pick", end, left: getParsedExpression(left), right: getParsedExpression(right) };
};

/**
 * Reads the forms that run to the end of their text: `smaller of a and b`, and a call with
 * several inputs, whose commas are its own. Null when `text` is neither.
 */
const findLongForm: Find = (text) => {
  const pick = findPick(text);
  if (pick !== null) return pick;
  const [phrase = "", inputs = ""] = getSides(text, OF) ?? [];
  return inputs.includes(SEPARATOR) ? getCall(phrase, inputs) : null;
};

/** Reads the last of `operators` in `text` with what stands on each side of it; null when it has none. */
const findMath = (text: string, operators: readonly MathOperator[]): HywayExpression | null => {
  const places = operators.map((operator) => ({ operator, at: text.lastIndexOf(` ${operator} `) }));
  const last = places.reduce((latest, place) => (place.at > latest.at ? place : latest));
  if (last.at < 0) return null;
  return {
    kind: "math",
    operator: last.operator,
    left: getParsedExpression(text.slice(0, last.at)),
    right: getParsedExpression(text.slice(last.at + last.operator.length + 2)),
  };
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

/** The forms an expression may take, loosest first: the first that reads a text is its reading. */
const FORMS: readonly Find[] = [
  findChoice,
  findMadeValue,
  findCondition,
  findListForm,
  findLongForm,
  findNumberForm,
  findPlainValue,
];

/**
 * Reads an expression. `when ..., otherwise` binds loosest, then `each ... as` and
 * `a type with`, then `or`, then `is` and `has`, then `followed by` and `without its`, then
 * a call with several inputs and `smaller of`, then `up to`, sums, products and a negation,
 * and tightest a call's or a field's `of`.
 */
export function getParsedExpression(text: string): HywayExpression {
  const form = FORMS.reduce<HywayExpression | null>((found, find) => found ?? find(text), null);
  if (form !== null) return form;
  const sides = getSides(text, OF);
  return sides === null ? { kind: "name", name: text.trim() } : getCall(...sides);
}
