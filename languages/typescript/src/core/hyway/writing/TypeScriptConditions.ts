import type { HywayExpression } from "../HywayExpression.js";
import type { HywaySentence } from "../HywaySentence.js";
import { getMappedOperation } from "../maps/getMappedOperation.js";
import { findEmptySearch } from "./findEmptySearch.js";
import { findStateOperation } from "./findStateOperation.js";
import { getCompared } from "./getCompared.js";
import { getNearness } from "./getNearness.js";
import { getOppositeOrder } from "./getOppositeOrder.js";
import { getTerm } from "./getTerm.js";
import { getTypeOf } from "./getTypeOf.js";
import type { HywayScope } from "./HywayScope.js";
import { isJoinedApart } from "./isJoinedApart.js";
import { typeNames } from "./typeNames.js";
import type { TypeScriptParts } from "./TypeScriptParts.js";

type GuardWord = NonNullable<HywaySentence["guard"]>["word"];
type Of<Kind extends HywayExpression["kind"]> = Extract<HywayExpression, { kind: Kind }>;
/** The code and the type of each side of a comparison. */
type Side = "left" | "leftType" | "right" | "rightType";
/** Writes a value where a hyway type is expected; "" expects none. */
type GetValue = (expression: HywayExpression, type: string) => string;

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
    const value = this.getValue(expression, "");
    return isNegated ? `!${getTerm(value)}` : value;
  }

  private getOrder(expression: Of<"compare">, word: GuardWord): string {
    const { operator } = expression;
    const left = this.getSide(expression.left, "");
    const right = this.getSide(expression.right, "");
    if (operator === "is about") {
      const taken = expression.right.kind === "math" ? `(${right})` : right;
      const distance = `Math.abs(${left} - ${taken})`;
      return getNearness(this.scope, expression.left, { distance, word });
    }
    return `${left} ${word === "unless" ? getOppositeOrder(operator) : operator} ${right}`;
  }

  /** One side of a comparison, where a hyway type is expected; "" expects none. */
  private getSide(expression: HywayExpression, type: string): string {
    return getCompared(this.getValue(expression, type), expression);
  }

  /**
   * Conditions joined by `&&` or `||`; not (a or b) is written as (not a) and (not b), the
   * way the games do.
   */
  private getJoined(expression: Of<"and" | "or">, word: GuardWord): string {
    const isAnd = (expression.kind === "and") === (word === "when");
    return expression.terms
      .map((term) => {
        const written = this.getCondition(term, word);
        return term.kind === "choose" || isJoinedApart(expression, term, word)
          ? `(${written})`
          : written;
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
    const items = getTerm(this.getValue(list, ""));
    if (equality === null) return `${items}.includes(${sought})`;
    return `${items}.some((${EACH}) => ${isFound})`;
  }

  /** `is nothing` and `is empty` as the map writes them; null for any other comparison. */
  private findStateCheck(expression: Of<"is">, word: GuardWord): string | null {
    const search = findEmptySearch(expression);
    if (search !== null) return this.getCondition(search, word === "when" ? "unless" : "when");
    const operation = findStateOperation(this.scope, expression, word);
    if (operation === null) return null;
    const value = getTerm(this.getValue(expression.left, ""));
    return getMappedOperation(this.scope.map, operation, { value, list: value });
  }

  private getComparison(expression: Of<"is">, word: GuardWord): string {
    const check = this.findStateCheck(expression, word);
    if (check !== null) return check;
    const leftType = getTypeOf(this.scope, expression.left);
    const rightType = getTypeOf(this.scope, expression.right);
    const left = this.getSide(expression.left, "");
    const right = this.getSide(expression.right, leftType);
    const equality = this.findEquality(leftType);
    const isSame = equality === null ? `${left} === ${right}` : `${equality}(${left}, ${right})`;
    const present = this.findPresenceCheck({ left, leftType, right, rightType });
    if (present !== null) {
      return word === "unless" ? `!(${present} && ${isSame})` : `${present} && ${isSame}`;
    }
    if (equality === null) return `${left} ${word === "unless" ? "!==" : "==="} ${right}`;
    return word === "unless" ? `!${isSame}` : isSame;
  }

  /** The check that must hold first when only one side of a comparison may be nothing. */
  private findPresenceCheck(sides: Readonly<Record<Side, string>>): string | null {
    const isLeftOptional = typeNames.isOptional(sides.leftType);
    const isRightOptional = typeNames.isOptional(sides.rightType);
    if (sides.rightType === "" || isLeftOptional === isRightOptional) return null;
    const value = isLeftOptional ? sides.left : sides.right;
    return getMappedOperation(this.scope.map, "{value} is not nothing", { value });
  }
}
