/**
 * A value in a hyway sentence: a name or word, a comparison (`status is ready`), several
 * conditions joined by `or`, or a call of another phrase (`direction queueable of queue, turn`).
 */
export type HywayExpression =
  | { readonly kind: "name"; readonly name: string }
  | { readonly kind: "is"; readonly left: HywayExpression; readonly right: HywayExpression }
  | { readonly kind: "or"; readonly terms: readonly HywayExpression[] }
  | { readonly kind: "call"; readonly phrase: string; readonly inputs: readonly HywayExpression[] };
