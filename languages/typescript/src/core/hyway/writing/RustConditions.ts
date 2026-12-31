import type { HywayExpression } from "../HywayExpression.js";
import type { HywaySentence } from "../HywaySentence.js";
import { getMappedOperation } from "../maps/getMappedOperation.js";
import { findChoiceWord } from "./findChoiceWord.js";
import { findStateOperation } from "./findStateOperation.js";
import { getNearness } from "./getNearness.js";
import { getOppositeOrder } from "./getOppositeOrder.js";
import { getTypeOf } from "./getTypeOf.js";
import type { HywayScope } from "./HywayScope.js";
import { isOneRustTerm } from "./isOneRustTerm.js";
import type { RustLists } from "./RustLists.js";
import type { RustNumbers } from "./RustNumbers.js";
import { typeNames } from "./typeNames.js";

type GuardWord = NonNullable<HywaySentence["guard"]>["word"];
type Of<Kind extends HywayExpression["kind"]> = Extract<HywayExpression, { kind: Kind }>;

/** What writing a condition needs of the writer of the expressions around it. */
interface Expressions {
  readonly scope: HywayScope;
  readonly numbers: RustNumbers;
  readonly lists: RustLists;
  /** Writes a value where a hyway type and a Rust number type are expected; "" expects neither. */
  getFitted(expression: HywayExpression, type: string, wanted: string): string;
}

/** How a range ends that a value is inside of when it is `<=` or `<` its end. */
const RANGES: Readonly<Partial<Record<Of<"compare">["operator"], string>>> = {
  "<=": "..=",
  "<": "..",
};

/** What `modulo` gives where a count is a multiple of another. */
const NO_REST = "0";

const isSame = (left: HywayExpression, right: HywayExpression): boolean =>
  JSON.stringify(left) === JSON.stringify(right);

/** Writes conditions as Rust, true when they hold (`when`) or when they do not (`unless`). */
export class RustConditions {
  private readonly scope: HywayScope;
  private readonly expressions: Expressions;

  constructor(expressions: Expressions) {
    this.scope = expressions.scope;
    this.expressions = expressions;
  }

  getCondition(expression: HywayExpression, word: GuardWord): string {
    const isNegated = word === "unless";
    const not = isNegated ? "!" : "";
    if (expression.kind === "is") return this.getComparison(expression, word);
    if (expression.kind === "compare") return this.getOrder(expression, word);
    if (expression.kind === "and") return this.getAllOf(expression, word);
    if (expression.kind === "has") return `${not}${this.expressions.lists.getSearch(expression)}`;
    if (expression.kind === "not") {
      return this.getCondition(expression.value, isNegated ? "when" : "unless");
    }
    if (expression.kind === "or") {
      return this.findRange(expression, word) ?? this.getAnyOf(expression, word);
    }
    return `${not}${this.getValue(expression, "")}`;
  }

  private getAllOf(expression: Of<"and">, word: GuardWord): string {
    return this.findBetween(expression, word) ?? this.getJoined(expression, word);
  }

  private getValue(expression: HywayExpression, type: string): string {
    return this.expressions.getFitted(expression, type, "");
  }

  /** The right side of a comparison, as the Rust number type its left side is kept in. */
  private getRightSide(expression: Of<"is" | "compare">, type: string): string {
    const wanted = this.expressions.numbers.getNatural(expression.left);
    return this.expressions.getFitted(expression.right, type, wanted);
  }

  private getOrder(expression: Of<"compare">, word: GuardWord): string {
    const { operator } = expression;
    const left = this.getValue(expression.left, "");
    const right = this.getRightSide(expression, "");
    if (operator === "is about") {
      const taken = expression.right.kind === "math" ? `(${right})` : right;
      const distance = `(${left} - ${taken}).abs()`;
      return getNearness(this.scope, expression.left, { distance, word });
    }
    return `${left} ${word === "unless" ? getOppositeOrder(operator) : operator} ${right}`;
  }

  /** `a < low or a > high` as the range `a` is outside of; null for any other `or`. */
  private findRange(expression: Of<"or">, word: GuardWord): string | null {
    const [below, above, ...others] = expression.terms;
    if (below?.kind !== "compare" || above?.kind !== "compare" || others.length > 0) return null;
    const isOutside = below.operator === "<" && above.operator === ">";
    if (!isOutside || !isSame(below.left, above.left)) return null;
    const range = `(${this.getRightSide(below, "")}..=${this.getRightSide(above, "")})`;
    const inside = `${range}.contains(&${this.getValue(below.left, "")})`;
    return word === "unless" ? inside : `!${inside}`;
  }

  /** `a >= low and a <= high`, or `a < high`, as the range `a` is inside of; null for any other `and`. */
  private findBetween(expression: Of<"and">, word: GuardWord): string | null {
    const [above, below, ...others] = expression.terms;
    if (above?.kind !== "compare" || below?.kind !== "compare" || others.length > 0) return null;
    const range = RANGES[below.operator];
    if (above.operator !== ">=" || range === undefined || !isSame(below.left, above.left)) {
      return null;
    }
    const ends = `(${this.getRightSide(above, "")}${range}${this.getRightSide(below, "")})`;
    const inside = `${ends}.contains(&${this.getValue(above.left, "")})`;
    return word === "unless" ? `!${inside}` : inside;
  }

  /** Conditions joined by `&&` or `||`; not (a or b) is written as (not a) and (not b). */
  private getJoined(expression: Of<"and" | "or">, word: GuardWord): string {
    const isAnd = (expression.kind === "and") === (word === "when");
    const other = expression.kind === "and" ? "or" : "and";
    return expression.terms
      .map((term) => {
        const written = this.getCondition(term, word);
        return term.kind === other ? `(${written})` : written;
      })
      .join(isAnd ? " && " : " || ");
  }

  /** Several words of one choice for one value are a `matches!`; anything else is joined. */
  private getAnyOf(expression: Of<"or">, word: GuardWord): string {
    const { terms } = expression;
    const [first] = terms;
    const subject = first?.kind === "is" ? first.left : null;
    const type = subject === null ? "" : getTypeOf(this.scope, subject);
    const words = terms.flatMap((term) =>
      term.kind === "is" &&
      subject !== null &&
      isSame(term.left, subject) &&
      findChoiceWord(this.scope, term.right, type) !== null
        ? [this.getValue(term.right, type)]
        : [],
    );
    if (subject === null || words.length < terms.length) return this.getJoined(expression, word);
    const value = this.getCondition(subject, "when");
    return `${word === "unless" ? "!" : ""}matches!(${value}, ${words.join(" | ")})`;
  }

  /** `is nothing` and `is empty` as the map writes them; null for any other comparison. */
  private findStateCheck(expression: Of<"is">, word: GuardWord): string | null {
    const operation = findStateOperation(this.scope, expression, word);
    if (operation === null) return null;
    const value = this.getValue(expression.left, "");
    return getMappedOperation(this.scope.map, operation, { value, list: value });
  }

  /**
   * `a modulo b is 0` as Rust asks it of a number that is never below zero, which Clippy wants;
   * null for any other comparison.
   */
  private findMultiple({ left: rest, right: none }: Of<"is">, word: GuardWord): string | null {
    if (rest.kind !== "math" || rest.operator !== "modulo") return null;
    const kept = this.expressions.numbers.getNatural(rest.left);
    if (none.kind !== "number" || none.text !== NO_REST || !kept.startsWith("u")) return null;
    const left = this.getValue(rest.left, "");
    const value = isOneRustTerm(left) ? left : `(${left})`;
    const divisor = this.expressions.getFitted(rest.right, "", kept);
    return `${word === "unless" ? "!" : ""}${value}.is_multiple_of(${divisor})`;
  }

  /** Two values compared; when only one side may be nothing, the other is wrapped to meet it. */
  private getComparison(expression: Of<"is">, word: GuardWord): string {
    const check = this.findStateCheck(expression, word) ?? this.findMultiple(expression, word);
    if (check !== null) return check;
    const operator = word === "unless" ? "!=" : "==";
    const leftType = getTypeOf(this.scope, expression.left);
    const rightType = getTypeOf(this.scope, expression.right);
    const left = this.getValue(expression.left, "");
    const right = this.getRightSide(expression, leftType);
    const isLeftOptional = typeNames.isOptional(leftType);
    if (isLeftOptional === typeNames.isOptional(rightType)) return `${left} ${operator} ${right}`;
    return isLeftOptional
      ? `${left} ${operator} Some(${right})`
      : `${right} ${operator} Some(${left})`;
  }
}
