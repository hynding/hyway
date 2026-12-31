import type { HywayExpression } from "../HywayExpression.js";
import type { HywaySentence } from "../HywaySentence.js";

type GuardWord = NonNullable<HywaySentence["guard"]>["word"];

/** Whether a condition is written as others joined by `&&` (`all`), by `||` (`any`) or as neither. */
const getJoint = (condition: HywayExpression, word: GuardWord): "all" | "any" | null => {
  if (condition.kind === "not") {
    return getJoint(condition.value, word === "when" ? "unless" : "when");
  }
  if (condition.kind !== "and" && condition.kind !== "or") return null;
  return (condition.kind === "and") === (word === "when") ? "all" : "any";
};

/**
 * Whether `term`, one of the conditions `whole` joins, joins others the other way, so that it
 * stands in parentheses: an opposite turns `and` into `or`. `word` says what is written of both.
 */
export function isJoinedApart(
  whole: HywayExpression,
  term: HywayExpression,
  word: GuardWord,
): boolean {
  const joint = getJoint(term, word);
  return joint !== null && joint !== getJoint(whole, word);
}
