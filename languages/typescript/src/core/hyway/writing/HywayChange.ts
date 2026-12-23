import type { HywayExpression } from "../HywayExpression.js";

/**
 * A change to a field of the state, checked and with its types worked out, as every writer
 * takes it: an `append` (to a list), an `increase` (of a number) or an `assign`. `type` is
 * the type its value must have, and `isOptional` says the field may also hold nothing while
 * the value is one that is there.
 */
export interface HywayChange {
  readonly kind: "append" | "increase" | "assign";
  readonly field: string;
  readonly value: HywayExpression;
  readonly type: string;
  readonly isOptional: boolean;
}
