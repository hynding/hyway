import type { HywayExpression } from "../../HywayExpression.js";
import { getTypeOf } from "../getTypeOf.js";
import type { HywayScope } from "../HywayScope.js";
import { typeNames } from "../typeNames.js";

const EMPTY = "empty";
const TYPE = "@";
const CHECKED: readonly string[] = [typeNames.nothing, typeNames.yesOrNo];

/**
 * How a test checks `left is right`: a `check` asks something of one value (`is nothing`,
 * `is empty`, `is yes`). Anything else compares two values a failure should show side by
 * side: `whole` for two lists or two values with fields, `plain` for the rest.
 */
export function getComparisonKind(
  scope: HywayScope,
  { left, right }: Extract<HywayExpression, { kind: "is" }>,
): "check" | "whole" | "plain" {
  if (right.kind === "name" && right.name === EMPTY) return "check";
  if (CHECKED.includes(getTypeOf(scope, right))) return "check";
  const type = typeNames.getPresent(getTypeOf(scope, left));
  const isWhole = typeNames.isList(type) || scope.items.get(type)?.kind === TYPE;
  return isWhole ? "whole" : "plain";
}
