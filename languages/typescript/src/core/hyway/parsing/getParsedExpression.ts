import type { HywayExpression } from "../HywayExpression.js";
import { getCaptures } from "./getCaptures.js";

const CHOOSE = /^(.+) when (.+), otherwise (.+)$/;
const WITHOUT = /^(.+) without its (first|last)$/;
const OR = " or ";
const IS = " is ";
const HAS = " has ";
const FOLLOWED_BY = " followed by ";
const OF = " of ";

/** The two sides of `text` around the first `word`, or null when it has none. */
const getSides = (text: string, word: string): [string, string] | null => {
  const at = text.indexOf(word);
  return at < 0 ? null : [text.slice(0, at), text.slice(at + word.length)];
};

/** Reads the forms that bind looser than a comparison; null when `text` is none of them. */
const findLooseForm = (text: string): HywayExpression | null => {
  const [chosen = "", condition = "", otherwise = ""] = getCaptures(CHOOSE, text) ?? [];
  if (chosen !== "") {
    return {
      kind: "choose",
      condition: getParsedExpression(condition),
      chosen: getParsedExpression(chosen),
      otherwise: getParsedExpression(otherwise),
    };
  }
  const terms = text.split(OR);
  return terms.length > 1 ? { kind: "or", terms: terms.map(getParsedExpression) } : null;
};

/** Reads `is` and `has`; null when `text` is neither. */
const findComparison = (text: string): HywayExpression | null => {
  const [left, right] = getSides(text, IS) ?? [];
  if (left !== undefined && right !== undefined) {
    return { kind: "is", left: getParsedExpression(left), right: getParsedExpression(right) };
  }
  const [list, item] = getSides(text, HAS) ?? [];
  if (list === undefined || item === undefined) return null;
  return { kind: "has", list: getParsedExpression(list), item: getParsedExpression(item) };
};

/** Reads the list forms `followed by` and `without its`; null when `text` is neither. */
const findListForm = (text: string): HywayExpression | null => {
  const [first, rest] = getSides(text, FOLLOWED_BY) ?? [];
  if (first !== undefined && rest !== undefined) {
    return { kind: "followed", first: getParsedExpression(first), rest: getParsedExpression(rest) };
  }
  const [list = "", end = ""] = getCaptures(WITHOUT, text) ?? [];
  if (end !== "first" && end !== "last") return null;
  return { kind: "without", list: getParsedExpression(list), end };
};

/**
 * Reads an expression. `when ..., otherwise` binds loosest, then `or`, then `is` and `has`,
 * then `followed by` and `without its`, then a call's `of`.
 */
export function getParsedExpression(text: string): HywayExpression {
  const form = findLooseForm(text) ?? findComparison(text) ?? findListForm(text);
  if (form !== null) return form;
  const [phrase, inputs] = getSides(text, OF) ?? [];
  if (phrase !== undefined && inputs !== undefined) {
    return { kind: "call", phrase, inputs: inputs.split(", ").map(getParsedExpression) };
  }
  return { kind: "name", name: text.trim() };
}
