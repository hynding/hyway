import type { HywayExpression } from "../HywayExpression.js";
import type { HywaySentence } from "../HywaySentence.js";
import { getTypeOf } from "./getTypeOf.js";
import type { HywayScope } from "./HywayScope.js";
import { typeNames } from "./typeNames.js";

const EMPTY = "empty";

/**
 * The operation of a language's map that a comparison with `nothing` or `empty` is, turned
 * round by `unless`; null for a comparison of two values.
 */
export function findStateOperation(
  scope: HywayScope,
  { right }: Extract<HywayExpression, { kind: "is" }>,
  word: NonNullable<HywaySentence["guard"]>["word"],
):
  | "{value} is nothing"
  | "{value} is not nothing"
  | "{list} is empty"
  | "{list} is not empty"
  | null {
  const isNegated = word === "unless";
  if (getTypeOf(scope, right) === typeNames.nothing) {
    return isNegated ? "{value} is not nothing" : "{value} is nothing";
  }
  if (right.kind !== "name" || right.name !== EMPTY) return null;
  return isNegated ? "{list} is not empty" : "{list} is empty";
}
