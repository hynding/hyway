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
 * `when` or `unless`. A `when` block holds its branches (`when`, `otherwise when`, `otherwise`),
 * and an `each` block the sentences it runs per item of its list. The message of a `refuse` is
 * its texts and the expressions between them, in order. A `draw`, which only a game's `## Board`
 * may hold, puts a picture on a cell, turned to face its `turn` when it has one. The picture's
 * name may have values in it, as a message does. A picture that slides to a new cell has an `id`,
 * which tells it from the others. `unknown` is a sentence the reader does not know yet, kept so
 * the rest of its file can be read.
 */
export type HywaySentence = (
  | { readonly kind: "give"; readonly value: HywayExpression }
  | { readonly kind: "add"; readonly value: HywayExpression; readonly field: string }
  | { readonly kind: "set"; readonly value: HywayExpression; readonly field: string }
  | { readonly kind: "stop" }
  | { readonly kind: "refuse"; readonly message: readonly (string | HywayExpression)[] }
  | { readonly kind: "let"; readonly name: string; readonly value: HywayExpression }
  | { readonly kind: "do"; readonly phrase: string; readonly inputs: readonly HywayExpression[] }
  | {
      readonly kind: "emit";
      readonly event: string;
      readonly pairs: readonly { readonly name: string; readonly value: HywayExpression }[];
    }
  | {
      readonly kind: "draw";
      readonly picture: readonly (string | HywayExpression)[];
      readonly at: HywayExpression;
      readonly turn: HywayExpression | null;
      readonly id: HywayExpression | null;
      readonly isPoppingIn: boolean;
      readonly isFadingOut: boolean;
    }
  | { readonly kind: "when"; readonly branches: readonly Branch[] }
  | {
      readonly kind: "each";
      readonly name: string;
      readonly list: HywayExpression;
      readonly sentences: readonly HywaySentence[];
    }
  | { readonly kind: "unknown" }
) & {
  readonly text: string;
  readonly guard: Guard | null;
};
