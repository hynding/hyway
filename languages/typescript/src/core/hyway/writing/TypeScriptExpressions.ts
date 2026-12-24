import { toCamelCase } from "../../patterns/naming-conventions/toCamelCase.js";
import { toPascalCase } from "../../patterns/naming-conventions/toPascalCase.js";
import type { HywayExpression } from "../HywayExpression.js";
import type { HywayItem } from "../HywayItem.js";
import type { HywaySentence } from "../HywaySentence.js";
import { findChoiceWord } from "./findChoiceWord.js";
import { findReference } from "./findReference.js";
import { getFound } from "./getFound.js";
import { getLocalWords } from "./getLocalWords.js";
import { getTypeOf } from "./getTypeOf.js";
import type { HywayScope } from "./HywayScope.js";
import { typeNames } from "./typeNames.js";

type GuardWord = NonNullable<HywaySentence["guard"]>["word"];
type Comparison = Extract<HywayExpression, { kind: "is" }>;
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

/** Writes hyway expressions as TypeScript, reading the state through the variable `stateName`. */
export class TypeScriptExpressions {
  private readonly scope: HywayScope;
  private readonly stateName: string;

  constructor(scope: HywayScope, stateName: string) {
    this.scope = scope;
    this.stateName = stateName;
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
    const owner = reference.owner === "state" ? "" : "options.";
    return `${this.stateName}.${owner}${toCamelCase(name)}`;
  }

  /** A value where a `type` is expected: one of the type's choice words, or any expression. */
  getValue(expression: HywayExpression, type: string): string {
    const word = findChoiceWord(this.scope, expression, typeNames.getPresent(type));
    if (word !== null) return `"${toCamelCase(word.name)}"`;
    switch (expression.kind) {
      case "name":
        return this.getNamed(expression.name);
      case "call":
        return this.getCall(expression.phrase, expression.inputs);
      case "choose": {
        const condition = this.getCondition(expression.condition, "when");
        const chosen = this.getValue(expression.chosen, type);
        return `${condition} ? ${chosen} : ${this.getValue(expression.otherwise, type)}`;
      }
      case "without":
        return `${this.getValue(expression.list, "")}.slice(${SLICES[expression.end]})`;
      case "followed":
        return `[${this.getValue(expression.first, "")}, ...${this.getValue(expression.rest, "")}]`;
      case "is":
      case "or":
      case "has":
        return this.getCondition(expression, "when");
    }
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
  getInputs(phrase: string, inputs: readonly HywayExpression[]): string[] {
    const expected = this.scope.items.get(phrase)?.inputs ?? [];
    return inputs.map((input, index) => this.getValue(input, expected[index]?.type ?? ""));
  }

  /** A word, a name in scope, or one of the game's own items that takes no input. */
  private getNamed(name: string): string {
    const value = VALUES[name];
    if (value !== undefined) return value;
    const isItem = findReference(this.scope, name) === null && this.scope.items.has(name);
    return isItem ? this.getCall(name, []) : this.getPath(name);
  }

  private getCall(phrase: string, inputs: readonly HywayExpression[]): string {
    const [list] = inputs;
    if (phrase === "first" && list !== undefined) {
      return `getRequiredItem(${this.getValue(list, "")}, 0)`;
    }
    if (phrase === "last" && list !== undefined) {
      const items = this.getValue(list, "");
      return `getRequiredItem(${items}, ${items}.length - 1)`;
    }
    const item = this.scope.items.get(phrase);
    const values = this.getInputs(phrase, inputs);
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
