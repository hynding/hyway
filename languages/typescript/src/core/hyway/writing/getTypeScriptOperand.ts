import type { HywayExpression } from "../HywayExpression.js";

type MathOperator = Extract<HywayExpression, { kind: "math" }>["operator"];

const SUMS: ReadonlySet<MathOperator> = new Set(["+", "-"]);
/** Written as a call of `Math.floor`, which holds its sides together by itself. */
const CALLED: MathOperator = "divided down by";

/**
 * The `code` of one side of a sum or product, in parentheses where Prettier puts them: around
 * a product of another operator (`(a * b) / c`) and a remainder inside a sum (`(a % b) + c`).
 */
export function getTypeScriptOperand(
  code: string,
  side: HywayExpression,
  operator: MathOperator,
): string {
  if (side.kind !== "math" || side.operator === CALLED || side.operator === operator) return code;
  const isPlainSum = SUMS.has(operator) && side.operator !== "modulo";
  return isPlainSum ? code : `(${code})`;
}
