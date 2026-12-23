import type { HywayExpression } from "./HywayExpression.js";

/** A trailing `when` or `unless` and the condition after it. */
interface Guard {
  readonly word: "when" | "unless";
  readonly condition: HywayExpression;
}

/** One branch of a `when` block: its condition (null for a plain `otherwise`) and its sentences. */
interface Branch {
  readonly condition: HywayExpression | null;
  readonly sentences: readonly HywaySentence[];
}

/**
 * One sentence of an item's logic. `text` is the sentence as written and `guard` its trailing
 * `when` or `unless`. A `when` block holds its branches (`when`, `otherwise when`, `otherwise`);
 * `unknown` is a sentence the reader does not know yet, kept so the rest of its file can be read.
 */
export type HywaySentence = (
  | { readonly kind: "give"; readonly value: HywayExpression }
  | { readonly kind: "add"; readonly value: HywayExpression; readonly field: string }
  | { readonly kind: "set"; readonly value: HywayExpression; readonly field: string }
  | { readonly kind: "stop" }
  | { readonly kind: "let"; readonly name: string; readonly value: HywayExpression }
  | { readonly kind: "do"; readonly phrase: string; readonly inputs: readonly HywayExpression[] }
  | {
      readonly kind: "emit";
      readonly event: string;
      readonly pairs: readonly { readonly name: string; readonly value: HywayExpression }[];
    }
  | { readonly kind: "when"; readonly branches: readonly Branch[] }
  | { readonly kind: "unknown" }
) & {
  readonly text: string;
  readonly guard: Guard | null;
};
