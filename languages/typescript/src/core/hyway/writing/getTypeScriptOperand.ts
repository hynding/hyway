import type { HywayExpression } from "../HywayExpression.js";
import { getCompared } from "./getCompared.js";

type Math = Extract<HywayExpression, { kind: "math" }>;
type MathOperator = Math["operator"];

const SUMS: ReadonlySet<MathOperator> = new Set(["+", "-"]);
/** Written as a call of `Math.floor`, which holds its sides together by itself. */
const CALLED: MathOperator = "divided down by";

/**
 * The `code` of one side of a sum or product, in parentheses where it is worked out first
 * (`(a + b) * c`, `a - (b - c)`) and where Prettier puts them: around a product of another
 * operator (`(a * b) / c`) and a remainder inside a sum (`(a % b) + c`).
 */
export function getTypeScriptOperand(
  code: string,
  { operator, right }: Math,
  side: HywayExpression,
): string {
  if (side.kind !== "math") return getCompared(code, side);
  if (side.operator === CALLED) return code;
  const isAlike = SUMS.has(side.operator) === SUMS.has(operator);
  if (isAlike && side === right) return `(${code})`;
  if (side.operator === operator) return code;
  const isPlainSum = SUMS.has(operator) && side.operator !== "modulo";
  return isPlainSum ? code : `(${code})`;
}
