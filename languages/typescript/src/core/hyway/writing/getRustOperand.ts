import type { HywayExpression } from "../HywayExpression.js";
import { getCompared } from "./getCompared.js";
import { getTerm } from "./getTerm.js";

type Math = Extract<HywayExpression, { kind: "math" }>;

const SUMS: ReadonlySet<Math["operator"]> = new Set(["+", "-"]);

/**
 * The `code` of one side of a sum or product, in parentheses only where it is worked out before
 * Rust would (`(a + b) * c`, `a - (b - c)`), as the compiler warns of any others.
 */
export function getRustOperand(
  code: string,
  { operator, right }: Math,
  side: HywayExpression,
): string {
  if (side.kind !== "math") return getCompared(code, side);
  const isSum = SUMS.has(side.operator);
  const isLooser = isSum && !SUMS.has(operator);
  const isAlike = isSum === SUMS.has(operator);
  return isLooser || (isAlike && side === right) ? getTerm(code) : code;
}
