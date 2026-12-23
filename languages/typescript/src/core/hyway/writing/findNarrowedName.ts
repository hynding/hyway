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

/**
 * The name a `when` block proves is there from then on: the block is `when name is nothing`
 * alone, the name is one a sentence introduced and may be nothing, and the block always
 * leaves the item. Null for any other sentence.
 */
export function findNarrowedName(scope: HywayScope, sentence: HywaySentence): string | null {
  const [branch, ...others] = sentence.kind === "when" ? sentence.branches : [];
  if (branch === undefined || others.length > 0 || !isLeavingBlock(branch.sentences)) return null;
  const name = findMissingName(branch.condition);
  const type = scope.locals.get(name ?? "") ?? "";
  return typeNames.isOptional(type) ? name : null;
}
