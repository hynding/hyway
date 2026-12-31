/** The words that work two numbers into one. */
type MathOperator = "+" | "-" | "*" | "/" | "divided down by" | "modulo";

/** One `name -> value` of a new value's fields. */
interface Pair {
  readonly name: string;
  readonly value: HywayExpression;
}

/**
 * A rule handed to the call above it. `name` is the input it is handed as and `items` the
 * names it gives what it is asked about. With a `word` its value is the condition it answers
 * by (`where _point_ is open when ...`); without one, what it gives (`where next node of
 * _node_, _step_ is ...`).
 */
interface Rule {
  readonly kind: "rule";
  readonly name: string;
  readonly items: readonly string[];
  readonly word: "when" | "unless" | null;
  readonly value: HywayExpression;
}

/**
 * A value in a hyway sentence: a name or word, a number, a comparison (`status is ready`,
 * `width < 4`, `speed is about 0.5`), the opposite of a condition (`not wrap`, `status is not ready`), several
 * conditions joined by `or` or by `and`, a call of another phrase or a field of a value
 * (`direction queueable of queue, turn`, `x of part`), with the rules under it, one of two values
 * (`snake when eating, otherwise body`), a search (`body has next`), a list short of one end
 * (`snake without its last`), a list with an item put first (`next followed by body`), a sum
 * or product (`width * height`), a negation (`-speedup ms`), the lesser or greater of two
 * numbers (`smaller of a and b`), a run of whole numbers (`0 up to length`), a list made from
 * another (`each _part_ in snake as x of part`), the items of a list a condition holds for
 * (`those _part_ in snake where x of part is 0`), whether one holds for some or all of them
 * (`any _part_ in snake where ...`, `every _part_ in snake where ...`), what each event of one
 * kind among several carries (`points of each clear in events`), the first event of a kind among
 * them, or nothing (`first clear in events`), a number rounded to a whole one (`nearest whole of
 * share`) or written with so many decimals (`share to 2 places`), a new value of a type
 * (`a grid point with x -> 1, y -> 2`), a value with some of its fields changed
 * (`level with gems -> found`), an empty list (`no directions`), a text with the values in its
 * braces in their places (`"{moves} slides"`) and the ticks a pose of a picture plays for once
 * (`length of "falling" in player`).
 */
export type HywayExpression =
  | { readonly kind: "name"; readonly name: string }
  | { readonly kind: "number"; readonly text: string }
  | { readonly kind: "is"; readonly left: HywayExpression; readonly right: HywayExpression }
  | {
      readonly kind: "compare";
      readonly operator: "<" | "<=" | ">" | ">=" | "is about";
      readonly left: HywayExpression;
      readonly right: HywayExpression;
    }
  | { readonly kind: "not"; readonly value: HywayExpression }
  | { readonly kind: "or"; readonly terms: readonly HywayExpression[] }
  | { readonly kind: "and"; readonly terms: readonly HywayExpression[] }
  | {
      readonly kind: "call";
      readonly phrase: string;
      readonly inputs: readonly HywayExpression[];
      readonly rules: readonly Rule[];
    }
  | {
      readonly kind: "choose";
      readonly condition: HywayExpression;
      readonly chosen: HywayExpression;
      readonly otherwise: HywayExpression;
    }
  | { readonly kind: "has"; readonly list: HywayExpression; readonly item: HywayExpression }
  | { readonly kind: "without"; readonly list: HywayExpression; readonly end: "first" | "last" }
  | { readonly kind: "followed"; readonly first: HywayExpression; readonly rest: HywayExpression }
  | {
      readonly kind: "math";
      readonly operator: MathOperator;
      readonly left: HywayExpression;
      readonly right: HywayExpression;
    }
  | { readonly kind: "negate"; readonly value: HywayExpression }
  | {
      readonly kind: "pick";
      readonly end: "smaller" | "larger";
      readonly left: HywayExpression;
      readonly right: HywayExpression;
    }
  | { readonly kind: "range"; readonly from: HywayExpression; readonly to: HywayExpression }
  | {
      readonly kind: "each";
      readonly name: string;
      readonly list: HywayExpression;
      readonly value: HywayExpression;
    }
  | {
      readonly kind: "those";
      readonly name: string;
      readonly list: HywayExpression;
      readonly condition: HywayExpression;
    }
  | {
      readonly kind: "search";
      readonly quantity: "any" | "every";
      readonly name: string;
      readonly list: HywayExpression;
      readonly condition: HywayExpression;
    }
  | {
      readonly kind: "carried";
      readonly field: string;
      readonly event: string;
      readonly list: HywayExpression;
    }
  | { readonly kind: "found"; readonly event: string; readonly list: HywayExpression }
  | { readonly kind: "nearest"; readonly value: HywayExpression }
  | { readonly kind: "places"; readonly value: HywayExpression; readonly places: string }
  | { readonly kind: "make"; readonly type: string; readonly pairs: readonly Pair[] }
  | {
      readonly kind: "with";
      readonly value: HywayExpression;
      readonly pairs: readonly Pair[];
    }
  | { readonly kind: "none"; readonly plural: string }
  | { readonly kind: "text"; readonly parts: readonly (string | HywayExpression)[] }
  | { readonly kind: "playing"; readonly pose: HywayExpression; readonly picture: string };
