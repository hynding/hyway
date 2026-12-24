import type { HywayExpression } from "../HywayExpression.js";
import type { HywaySentence } from "../HywaySentence.js";
import type { HywayScope } from "./HywayScope.js";
import { isLeavingBlock } from "./isLeavingBlock.js";
import { typeNames } from "./typeNames.js";

/** The name a condition says is nothing (`name is nothing`), or null for any other condition. */
const findMissingName = (condition: HywayExpression | null): string | null => {
  if (condition?.kind !== "is" || condition.left.kind !== "name") return null;
  const { left, right } = condition;
  return right.kind === "name" && right.name === typeNames.nothing ? left.name : null;
};

/** The condition under which the sentence always leaves the item, or null when it has none. */
const findLeavingCondition = (sentence: HywaySentence): HywayExpression | null => {
  if (sentence.kind !== "when") {
    const isLeft = isLeavingBlock([{ ...sentence, guard: null }]);
    return isLeft && sentence.guard?.word === "when" ? sentence.guard.condition : null;
  }
  const [branch, ...others] = sentence.branches;
  if (branch === undefined || others.length > 0) return null;
  return isLeavingBlock(branch.sentences) ? branch.condition : null;
};

/**
 * The name a sentence proves is there from then on: it leaves the item when the name is
 * nothing, as the block `when name is nothing` that ends in a `stop` or `give`, or as
 * `stop when name is nothing`, and the name is one a sentence introduced and may be nothing.
 * Null for any other sentence.
 */
export function findNarrowedName(scope: HywayScope, sentence: HywaySentence): string | null {
  const name = findMissingName(findLeavingCondition(sentence));
  const type = scope.locals.get(name ?? "") ?? "";
  return typeNames.isOptional(type) ? name : null;
}
