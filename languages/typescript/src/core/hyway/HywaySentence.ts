import type { HywayExpression } from "./HywayExpression.js";

/**
 * One sentence of an item's logic. `guard` is its trailing `when` or `unless` and the
 * condition after it.
 */
export type HywaySentence = (
  | { readonly kind: "give"; readonly value: HywayExpression }
  | { readonly kind: "add"; readonly value: HywayExpression; readonly field: string }
  | { readonly kind: "set"; readonly value: HywayExpression; readonly field: string }
) & {
  readonly guard: {
    readonly word: "when" | "unless";
    readonly condition: HywayExpression;
  } | null;
};
