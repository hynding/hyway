/**
 * A value in a hyway sentence: a name or word, a comparison (`status is ready`), several
 * conditions joined by `or`, a call of another phrase (`direction queueable of queue, turn`),
 * one of two values (`snake when eating, otherwise body`), a search (`body has next`), a list
 * short of one end (`snake without its last`) or a list with an item put first
 * (`next followed by body`).
 */
export type HywayExpression =
  | { readonly kind: "name"; readonly name: string }
  | { readonly kind: "is"; readonly left: HywayExpression; readonly right: HywayExpression }
  | { readonly kind: "or"; readonly terms: readonly HywayExpression[] }
  | { readonly kind: "call"; readonly phrase: string; readonly inputs: readonly HywayExpression[] }
  | {
      readonly kind: "choose";
      readonly condition: HywayExpression;
      readonly chosen: HywayExpression;
      readonly otherwise: HywayExpression;
    }
  | { readonly kind: "has"; readonly list: HywayExpression; readonly item: HywayExpression }
  | { readonly kind: "without"; readonly list: HywayExpression; readonly end: "first" | "last" }
  | { readonly kind: "followed"; readonly first: HywayExpression; readonly rest: HywayExpression };
