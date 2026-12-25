import type { HywayExpression } from "./HywayExpression.js";
import type { HywaySentence } from "./HywaySentence.js";

/**
 * One line of what a step means: a sentence of logic (`let`, `set`, `do`), an `each` with
 * the lines it runs per item, an `expect` with its condition (negated after `expect not`),
 * `expect name is not nothing` (`present`), `expect new game with ... refuses with message`
 * (`refused`, whose sentence is the creation), `fill options from the table`, a `where` line
 * naming the rows of the step's table (`table`) or giving a placeholder's type and how one
 * value is written (`written`), `native`, and `unknown` for a line the reader does not know yet.
 */
export type HywayStepLine = (
  | { readonly kind: "sentence"; readonly sentence: HywaySentence }
  | {
      readonly kind: "each";
      readonly name: string;
      readonly list: HywayExpression;
      readonly lines: readonly HywayStepLine[];
    }
  | { readonly kind: "expect"; readonly isNegated: boolean; readonly condition: HywayExpression }
  | { readonly kind: "present"; readonly name: string }
  | {
      readonly kind: "refused";
      readonly sentence: Extract<HywaySentence, { kind: "do" }>;
      readonly message: string;
    }
  | { readonly kind: "fill"; readonly phrase: string }
  | { readonly kind: "table"; readonly name: string; readonly type: string }
  | {
      readonly kind: "written";
      readonly name: string;
      readonly type: string;
      readonly pattern: string;
    }
  | { readonly kind: "native" }
  | { readonly kind: "unknown" }
) & {
  readonly text: string;
};
