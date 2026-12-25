import type { HywayExpression } from "../HywayExpression.js";
import type { HywaySentence } from "../HywaySentence.js";
import { findChoiceWord } from "./findChoiceWord.js";
import { getOppositeOrder } from "./getOppositeOrder.js";
import { getTypeOf } from "./getTypeOf.js";
import type { HywayScope } from "./HywayScope.js";
import { typeNames } from "./typeNames.js";

type GuardWord = NonNullable<HywaySentence["guard"]>["word"];
type Of<Kind extends HywayExpression["kind"]> = Extract<HywayExpression, { kind: Kind }>;
/** Writes a value where a hyway type and a Rust number type are expected; "" expects neither. */
type GetFitted = (expression: HywayExpression, type: string, wanted: string) => string;
/** The Rust number type a value is kept in; "" when it is no number or is not known. */
type GetNatural = (expression: HywayExpression) => string;

const EMPTY = "empty";

const isSame = (left: HywayExpression, right: HywayExpression): boolean =>
  JSON.stringify(left) === JSON.stringify(right);

/** Writes conditions as Rust, true when they hold (`when`) or when they do not (`unless`). */
export class RustConditions {
  private readonly scope: HywayScope;
  private readonly getFitted: GetFitted;
  private readonly getNatural: GetNatural;

  constructor(scope: HywayScope, getFitted: GetFitted, getNatural: GetNatural) {
    this.scope = scope;
    this.getFitted = getFitted;
    this.getNatural = getNatural;
  }

  getCondition(expression: HywayExpression, word: GuardWord): string {
    const isNegated = word === "unless";
    const not = isNegated ? "!" : "";
    if (expression.kind === "is") return this.getComparison(expression, word);
    if (expression.kind === "compare") return this.getOrder(expression, word);
    if (expression.kind === "and") return this.getJoined(expression, word);
    if (expression.kind === "has") return `${not}${this.getSearch(expression)}`;
    if (expression.kind === "not") {
      return this.getCondition(expression.value, isNegated ? "when" : "unless");
    }
    if (expression.kind !== "or") return `${not}${this.getValue(expression, "")}`;
    return this.findRange(expression, word) ?? this.getAnyOf(expression, word);
  }

  private getSearch({ list, item }: Of<"has">): string {
    const itemType = typeNames.getItem(getTypeOf(this.scope, list));
    return `${this.getValue(list, "")}.contains(&${this.getValue(item, itemType)})`;
  }

  private getValue(expression: HywayExpression, type: string): string {
    return this.getFitted(expression, type, "");
  }

  /** The right side of a comparison, as the Rust number type its left side is kept in. */
  private getRightSide(expression: Of<"is" | "compare">, type: string): string {
    return this.getFitted(expression.right, type, this.getNatural(expression.left));
  }

  private getOrder(expression: Of<"compare">, word: GuardWord): string {
    const { operator } = expression;
    const written = word === "unless" ? getOppositeOrder(operator) : operator;
    return `${this.getValue(expression.left, "")} ${written} ${this.getRightSide(expression, "")}`;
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

  /** `is nothing` and `is empty` as the methods that ask it; null for any other comparison. */
  private findStateCheck(expression: Of<"is">, word: GuardWord): string | null {
    const isNegated = word === "unless";
    const left = this.getValue(expression.left, "");
    if (getTypeOf(this.scope, expression.right) === typeNames.nothing) {
      return `${left}.${isNegated ? "is_some" : "is_none"}()`;
    }
    const isEmptiness = expression.right.kind === "name" && expression.right.name === EMPTY;
    return isEmptiness ? `${isNegated ? "!" : ""}${left}.is_empty()` : null;
  }

  /** Two values compared; when only one side may be nothing, the other is wrapped to meet it. */
  private getComparison(expression: Of<"is">, word: GuardWord): string {
    const check = this.findStateCheck(expression, word);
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
