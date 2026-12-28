import type { HywayExpression } from "../../HywayExpression.js";

/**
 * Where a step's lines fix the type of one of its placeholders: a `where ... written` line
 * (`written`), an input of an item it is handed to (`input`), a field it is put in
 * (`field`, whose `owner` is the type that has it, "" for the state), a value it is
 * compared with (`like`, or with whose items when `isItem`), the end of a run of whole
 * numbers (`count`), the list an `each` goes through, whose items have a source of their own
 * (`items`), or a source that reads an item of a list a condition is asked about (`inner`).
 */
export type HywayPlaceholderSource =
  | { readonly kind: "written"; readonly type: string }
  | { readonly kind: "input"; readonly phrase: string; readonly index: number }
  | { readonly kind: "field"; readonly owner: string; readonly name: string }
  | { readonly kind: "like"; readonly expression: HywayExpression; readonly isItem: boolean }
  | { readonly kind: "count" }
  | { readonly kind: "items"; readonly of: HywayPlaceholderSource }
  | {
      readonly kind: "inner";
      readonly name: string;
      readonly list: HywayExpression;
      readonly of: HywayPlaceholderSource;
    };
