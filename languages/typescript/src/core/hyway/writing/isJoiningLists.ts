import type { HywayExpression } from "../HywayExpression.js";
import { getTypeOf } from "./getTypeOf.js";
import type { HywayScope } from "./HywayScope.js";
import { typeNames } from "./typeNames.js";

/** Whether what is followed by a list is a list of the same type, and not one item of it. */
export function isJoiningLists(
  scope: HywayScope,
  { first, rest }: Extract<HywayExpression, { kind: "followed" }>,
): boolean {
  const type = getTypeOf(scope, first);
  return typeNames.isList(type) && type === getTypeOf(scope, rest);
}
