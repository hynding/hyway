import { toCamelCase } from "../../patterns/naming-conventions/toCamelCase.js";
import { toPascalCase } from "../../patterns/naming-conventions/toPascalCase.js";
import type { HywayExpression } from "../HywayExpression.js";
import type { HywayItem } from "../HywayItem.js";
import type { HywayRule } from "../HywayRule.js";
import type { HywaySentence } from "../HywaySentence.js";
import type { ExpressionHandlers } from "./ExpressionHandlers.js";
import { findChoiceWord } from "./findChoiceWord.js";
import { findFieldType } from "./findFieldType.js";
import { findReference } from "./findReference.js";
import { getCallInputs } from "./getCallInputs.js";
import { getFound } from "./getFound.js";
import { getHandledExpression } from "./getHandledExpression.js";
import { getLocalWords } from "./getLocalWords.js";
import { getRuleShape } from "./getRuleShape.js";
import { getTypeOf } from "./getTypeOf.js";
import type { HywayScope } from "./HywayScope.js";
import { typeNames } from "./typeNames.js";

type GuardWord = NonNullable<HywaySentence["guard"]>["word"];
type Of<Kind extends HywayExpression["kind"]> = Extract<HywayExpression, { kind: Kind }>;
type Comparison = Of<"is">;
/** The code and the type of each side of a comparison. */
type Side = "left" | "leftType" | "right" | "rightType";

const VALUES: Readonly<Record<string, string>> = { yes: "true", no: "false", nothing: "null" };
/** The built-in types, as `languages/hyway/maps/typescript.yaml` spells them; the map is not read yet. */
const TYPES: Readonly<Record<string, string>> = {
  number: "number",
  integer: "number",
  count: "number",
  "yes or no": "boolean",
  text: "string",
};
/** How the name of a game's own item starts, by its kind. */
const NAME_STARTS: Readonly<Record<string, string>> = { "%": "get ", "?": "is " };
const EMPTY = "empty";
/** What `slice` takes to leave out one end of a list. */
const SLICES = { first: "1", last: "0, -1" };
/** The name a search gives each item of the list it looks through. */
const EACH = "each";
/** The `Math` functions that take the lesser and the greater of two numbers. */
const PICKS = { smaller: "min", larger: "max" };

/**
 * Writes hyway expressions as TypeScript, reading the state through the variable `stateName`
 * and the options through `optionsPath`.
 */
export class TypeScriptExpressions {
  private readonly scope: HywayScope;
  private readonly stateName: string;
  private readonly optionsPath: string;

  constructor(scope: HywayScope, stateName: string, optionsPath: string) {
    this.scope = scope;
    this.stateName = stateName;
    this.optionsPath = optionsPath;
  }

  getTypeName(type: string): string {
    if (typeNames.isOptional(type)) return `${this.getTypeName(typeNames.getPresent(type))} | null`;
    if (typeNames.isList(type)) return `${this.getTypeName(typeNames.getItem(type))}[]`;
    return this.scope.names[type] ?? TYPES[type] ?? toPascalCase(type);
  }

  /** The name of the function a game's own item is written as. */
  getItemName(item: HywayItem): string {
    const start = NAME_STARTS[item.kind] ?? "";
    return this.scope.names[item.phrase] ?? toCamelCase(`${start}${item.phrase}`);
  }

  getPath(name: string): string {
    const reference = getFound(findReference(this.scope, name), `the name "${name}"`);
    if (reference.owner === "local") return toCamelCase(getLocalWords(name, reference.type));
    if (reference.owner === "input") return toCamelCase(name);
    const owner = reference.owner === "state" ? this.stateName : this.optionsPath;
    return `${owner}.${toCamelCase(name)}`;
  }

  /** A value where a `type` is expected: one of the type's choice words, or any expression. */
  getValue(expression: HywayExpression, type: string): string {
    const word = findChoiceWord(this.scope, expression, typeNames.getPresent(type));
    if (word !== null) return `"${toCamelCase(word.name)}"`;
    return getHandledExpression(expression, this.getHandlers(type));
  }

  private getHandlers(type: string): ExpressionHandlers<string> {
    const getCondition = (expression: HywayExpression): string =>
      this.getCondition(expression, "when");
    return {
      name: (expression) => this.getNamed(expression.name),
      number: (expression) => expression.text,
      call: (expression) => this.getCall(expression),
      choose: (expression) => {
        const chosen = this.getValue(expression.chosen, type);
        const otherwise = this.getValue(expression.otherwise, type);
        return `${getCondition(expression.condition)} ? ${chosen} : ${otherwise}`;
      },
      without: (expression) =>
        `${this.getValue(expression.list, "")}.slice(${SLICES[expression.end]})`,
      followed: (expression) =>
        `[${this.getValue(expression.first, "")}, ...${this.getValue(expression.rest, "")}]`,
      is: getCondition,
      or: getCondition,
      has: getCondition,
      math: (expression) => this.getMath(expression),
      negate: (expression) => `-${this.getValue(expression.value, "")}`,
      pick: (expression) => {
        const sides = `${this.getValue(expression.left, "")}, ${this.getValue(expression.right, "")}`;
        return `Math.${PICKS[expression.end]}(${sides})`;
      },
      range: () => {
        throw new RangeError('hyway cannot write "up to" yet, but as the list of an "each"');
      },
      each: (expression) => this.getEach(expression),
      make: (expression) => this.getMade(expression),
      none: () => "[]",
    };
  }

  private getMath(expression: Of<"math">): string {
    const left = this.getValue(expression.left, "");
    const right = this.getValue(expression.right, "");
    if (expression.operator === "divided down by") return `Math.floor(${left} / ${right})`;
    return `${left} ${expression.operator === "modulo" ? "%" : expression.operator} ${right}`;
  }

  /**
   * A list made from another with `map`, or from the whole numbers below a count with
   * `Array.from`. The item's name holds its type while the value is written.
   */
  private getEach(expression: Of<"each">): string {
    const { name, list, value } = expression;
    const itemType = typeNames.getItem(getTypeOf(this.scope, list));
    this.scope.locals.set(name, itemType);
    const item = this.getPath(name);
    const made = this.getValue(value, "");
    this.scope.locals.delete(name);
    const body = value.kind === "make" ? `(${made})` : made;
    if (list.kind !== "range") return `${this.getValue(list, "")}.map((${item}) => ${body})`;
    if (list.from.kind !== "number" || list.from.text !== "0") {
      throw new RangeError('hyway cannot write "up to" yet, but from 0');
    }
    return `Array.from({ length: ${this.getValue(list.to, "")} }, (_, ${item}) => ${body})`;
  }

  /** A new value of a type: an object with a key for each pair. */
  private getMade(expression: Of<"make">): string {
    const pairs = expression.pairs.map((pair) => {
      const fieldType = findFieldType(this.scope, expression.type, pair.name) ?? "";
      const key = toCamelCase(pair.name);
      const value = this.getValue(pair.value, fieldType);
      return key === value ? key : `${key}: ${value}`;
    });
    return `{ ${pairs.join(", ")} }`;
  }

  /** The condition as code that is true when it holds (`when`) or when it does not (`unless`). */
  getCondition(expression: HywayExpression, word: GuardWord): string {
    const isNegated = word === "unless";
    const not = isNegated ? "!" : "";
    if (expression.kind === "is") return this.getComparison(expression, word);
    if (expression.kind === "has") {
      return `${not}${this.getSearch(expression.list, expression.item)}`;
    }
    if (expression.kind !== "or") return `${not}${this.getValue(expression, "")}`;
    // Not (a or b) is written as (not a) and (not b), the way the games do.
    return expression.terms
      .map((term) => this.getCondition(term, word))
      .join(isNegated ? " && " : " || ");
  }

  /** A call's inputs as code, each where the called item's input of the same place expects it. */
  getInputs(phrase: string, inputs: Of<"call">["inputs"], rules: Of<"call">["rules"]): string[] {
    const item = this.scope.items.get(phrase);
    return getCallInputs(item, inputs, rules).map((input, index) => {
      const type = item?.inputs[index]?.type ?? "";
      return input.kind === "rule" ? this.getRule(input, type) : this.getValue(input, type);
    });
  }

  /** A rule as an arrow function. The names it gives hold their types while its value is written. */
  private getRule(rule: HywayRule, type: string): string {
    const { items, provides } = getRuleShape(rule, type);
    for (const item of items) this.scope.locals.set(item.name, item.type);
    const names = items.map((item) => this.getPath(item.name)).join(", ");
    const value =
      rule.word === null
        ? this.getValue(rule.value, provides)
        : this.getCondition(rule.value, rule.word);
    for (const item of items) this.scope.locals.delete(item.name);
    return `(${names}) => ${rule.value.kind === "make" ? `(${value})` : value}`;
  }

  /** A word, a name in scope, or one of the game's own items that takes no input. */
  private getNamed(name: string): string {
    const value = VALUES[name];
    if (value !== undefined) return value;
    const isItem = findReference(this.scope, name) === null && this.scope.items.has(name);
    return isItem ? this.getCall({ phrase: name, inputs: [], rules: [] }) : this.getPath(name);
  }

  /** `first of list`, `last of list` and a field of a value; null for any other call. */
  private findMember(phrase: string, inputs: readonly HywayExpression[]): string | null {
    const [owner, ...others] = inputs;
    if (owner === undefined || others.length > 0) return null;
    const value = this.getValue(owner, "");
    if (phrase === "first") return `getRequiredItem(${value}, 0)`;
    if (phrase === "last") return `getRequiredItem(${value}, ${value}.length - 1)`;
    const fieldType = findFieldType(this.scope, getTypeOf(this.scope, owner), phrase);
    return fieldType === null ? null : `${value}.${toCamelCase(phrase)}`;
  }

  private getCall({ phrase, inputs, rules }: Omit<Of<"call">, "kind">): string {
    const member = this.findMember(phrase, inputs);
    if (member !== null) return member;
    const item = this.scope.items.get(phrase);
    const values = this.getInputs(phrase, inputs, rules);
    if (item !== undefined && item.sentences.length > 0) {
      return `${this.getItemName(item)}(${[this.stateName, ...values].join(", ")})`;
    }
    const wrapped = getFound(item?.wraps.typescript, `the typescript export of "${phrase}"`);
    return `${wrapped.name}(${values.join(", ")})`;
  }

  /** The export that tells two values of `type` alike, or null when `===` does. */
  private findEquality(type: string): string | null {
    return this.scope.items.get(typeNames.getPresent(type))?.wraps.typescript?.equalBy ?? null;
  }

  private getSearch(list: HywayExpression, item: HywayExpression): string {
    const items = this.getValue(list, "");
    const itemType = typeNames.getItem(getTypeOf(this.scope, list));
    const sought = this.getValue(item, itemType);
    const equality = this.findEquality(itemType);
    if (equality === null) return `${items}.includes(${sought})`;
    return `${items}.some((${EACH}) => ${equality}(${EACH}, ${sought}))`;
  }

  private getComparison(expression: Comparison, word: GuardWord): string {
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
