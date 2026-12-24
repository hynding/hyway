import type { HywayExpression } from "../HywayExpression.js";

/** One function per kind of expression, each taking an expression of its own kind. */
export type ExpressionHandlers<Result> = {
  readonly [Kind in HywayExpression["kind"]]: (
    expression: Extract<HywayExpression, { kind: Kind }>,
  ) => Result;
};
