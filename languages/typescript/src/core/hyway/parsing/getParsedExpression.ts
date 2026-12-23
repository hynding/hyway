import type { HywayExpression } from "../HywayExpression.js";

const OR = " or ";
const IS = " is ";
const OF = " of ";

/** The two sides of `text` around the first `word`, or null when it has none. */
const getSides = (text: string, word: string): [string, string] | null => {
  const at = text.indexOf(word);
  return at < 0 ? null : [text.slice(0, at), text.slice(at + word.length)];
};

/** Reads an expression: `or` binds loosest, then `is`, then a call's `of`. */
export function getParsedExpression(text: string): HywayExpression {
  const terms = text.split(OR);
  if (terms.length > 1) return { kind: "or", terms: terms.map(getParsedExpression) };
  const comparison = getSides(text, IS);
  if (comparison !== null) {
    const [left, right] = comparison;
    return { kind: "is", left: getParsedExpression(left), right: getParsedExpression(right) };
  }
  const call = getSides(text, OF);
  if (call !== null) {
    const [phrase, inputs] = call;
    return { kind: "call", phrase, inputs: inputs.split(", ").map(getParsedExpression) };
  }
  return { kind: "name", name: text.trim() };
}
