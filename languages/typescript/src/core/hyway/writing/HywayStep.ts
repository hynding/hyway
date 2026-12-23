import type { HywayExpression } from "../HywayExpression.js";
import type { HywaySentence } from "../HywaySentence.js";

/**
 * One sentence of a transition, checked and with its types worked out, as every writer
 * takes it. A `give` hands back a value, perhaps under a guard. A change to a field of the
 * state is an `append` (to a list), an `increase` (of a number) or an `assign`; `type` is
 * the type its value must have, and `isOptional` says the field may also hold nothing while
 * the value is one that is there.
 */
export type HywayStep =
  | {
      readonly kind: "give";
      readonly value: HywayExpression;
      readonly guard: HywaySentence["guard"];
    }
  | {
      readonly kind: "append";
      readonly field: string;
      readonly value: HywayExpression;
      readonly type: string;
    }
  | {
      readonly kind: "increase";
      readonly field: string;
      readonly value: HywayExpression;
      readonly type: string;
    }
  | {
      readonly kind: "assign";
      readonly field: string;
      readonly value: HywayExpression;
      readonly type: string;
      readonly isOptional: boolean;
    };
