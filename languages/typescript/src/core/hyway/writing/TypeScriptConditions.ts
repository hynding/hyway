import type { HywayExpression } from "../HywayExpression.js";
import type { HywaySentence } from "../HywaySentence.js";
import { getOppositeOrder } from "./getOppositeOrder.js";
import { getTypeOf } from "./getTypeOf.js";
import type { HywayScope } from "./HywayScope.js";
import { typeNames } from "./typeNames.js";
import type { TypeScriptParts } from "./TypeScriptParts.js";

type GuardWord = NonNullable<HywaySentence["guard"]>["word"];
type Of<Kind extends HywayExpression["kind"]> = Extract<HywayExpression, { kind: Kind }>;
/** The code and the type of each side of a comparison. */
type Side = "left" | "leftType" | "right" | "rightType";
/** Writes a value where a hyway type is expected; "" expects none. */
type GetValue = (expression: HywayExpression, type: string) => string;

const EMPTY = "empty";
/** The name a search gives each item of the list it looks through. */
const EACH = "each";

/** Writes conditions as TypeScript, true when they hold (`when`) or when they do not (`unless`). */
export class TypeScriptConditions {
  private readonly scope: HywayScope;
  private readonly parts: TypeScriptParts;
  private readonly getValue: GetValue;

  constructor(scope: HywayScope, parts: TypeScriptParts, getValue: GetValue) {
    this.scope = scope;
    this.parts = parts;
    this.getValue = getValue;
  }

  getCondition(expression: HywayExpression, word: GuardWord): string {
    const isNegated = word === "unless";
    const not = isNegated ? "!" : "";
    if (expression.kind === "is") return this.getComparison(expression, word);
    if (expression.kind === "compare") return this.getOrder(expression, word);
    if (expression.kind === "has") {
      return `${not}${this.getSearch(expression.list, expression.item)}`;
    }
    if (expression.kind === "not") {
      return this.getCondition(expression.value, isNegated ? "when" : "unless");
    }
    if (expression.kind === "or" || expression.kind === "and") {
      return this.getJoined(expression, word);
    }
    return `${not}${this.getValue(expression, "")}`;
  }

  private getOrder(expression: Of<"compare">, word: GuardWord): string {
    const { operator } = expression;
    const written = word === "unless" ? getOppositeOrder(operator) : operator;
    return `${this.getValue(expression.left, "")} ${written} ${this.getValue(expression.right, "")}`;
  }

  /**
   * Conditions joined by `&&` or `||`; not (a or b) is written as (not a) and (not b), the
   * way the games do.
   */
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

  /** The export that tells two values of `type` alike, or null when `===` does. */
  private findEquality(type: string): string | null {
    return this.scope.items.get(typeNames.getPresent(type))?.wraps.typescript?.equalBy ?? null;
  }

  private getSearch(list: HywayExpression, item: HywayExpression): string {
    const itemType = typeNames.getItem(getTypeOf(this.scope, list));
    const sought = this.getValue(item, itemType);
    const equality = this.findEquality(itemType);
    const isFound = equality === null ? `${EACH} === ${sought}` : `${equality}(${EACH}, ${sought})`;
    const partSearch = this.parts.findSearch(list, isFound);
    if (partSearch !== null) return partSearch;
    const items = this.getValue(list, "");
    if (equality === null) return `${items}.includes(${sought})`;
    return `${items}.some((${EACH}) => ${isFound})`;
  }

  private getComparison(expression: Of<"is">, word: GuardWord): string {
    const operator = word === "unless" ? "!==" : "===";
    const leftType = getTypeOf(this.scope, expression.left);
    const rightType = getTypeOf(this.scope, expression.right);
    const left = this.getValue(expression.left, "");
    if (rightType === typeNames.nothing) return `${left} ${operator} null`;
    if (expression.right.kind === "name" && expression.right.name === EMPTY) {
      return `${left}.length ${operator} 0`;
    }
    const right = this.getValue(expression.right, leftType);
    const equality = this.findEquality(leftType);
    const isSame = equality === null ? `${left} === ${right}` : `${equality}(${left}, ${right})`;
    const present = this.findPresenceCheck({ left, leftType, right, rightType });
    if (present !== null) {
      return word === "unless" ? `!(${present} && ${isSame})` : `${present} && ${isSame}`;
    }
    if (equality === null) return `${left} ${operator} ${right}`;
    return word === "unless" ? `!${isSame}` : isSame;
  }

  /** The check that must hold first when only one side of a comparison may be nothing. */
  private findPresenceCheck(sides: Readonly<Record<Side, string>>): string | null {
    const isLeftOptional = typeNames.isOptional(sides.leftType);
    const isRightOptional = typeNames.isOptional(sides.rightType);
    if (sides.rightType === "" || isLeftOptional === isRightOptional) return null;
    return `${isLeftOptional ? sides.left : sides.right} !== null`;
  }
}
