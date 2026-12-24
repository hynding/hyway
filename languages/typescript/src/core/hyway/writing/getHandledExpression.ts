import type { HywayExpression } from "../HywayExpression.js";
import type { ExpressionHandlers } from "./ExpressionHandlers.js";

/** What the handler for `expression`'s kind makes of it. */
export function getHandledExpression<Result>(
  expression: HywayExpression,
  handlers: ExpressionHandlers<Result>,
): Result {
  // The handler under a kind takes that kind, which the compiler cannot follow through the lookup.
  const handle = handlers[expression.kind] as (expression: HywayExpression) => Result;
  return handle(expression);
}
