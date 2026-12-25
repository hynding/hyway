import type { HywayExpression } from "../HywayExpression.js";
import { getInnerExpressions } from "./getInnerExpressions.js";

/** Every name an expression reads and every phrase it calls, once for each time it does. */
export function getReadNames(expression: HywayExpression): string[] {
  return [
    ...(expression.kind === "name" ? [expression.name] : []),
    ...(expression.kind === "call" ? [expression.phrase] : []),
    ...getInnerExpressions(expression).flatMap(getReadNames),
  ];
}
