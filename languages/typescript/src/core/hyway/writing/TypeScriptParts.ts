import { toCamelCase } from "../../patterns/naming-conventions/toCamelCase.js";
import type { HywayExpression } from "../HywayExpression.js";
import { findReference } from "./findReference.js";
import { getKeptParts } from "./getKeptParts.js";
import type { HywayScope } from "./HywayScope.js";
import { isJoiningLists } from "./isJoiningLists.js";
import { typeNames } from "./typeNames.js";

type Of<Kind extends HywayExpression["kind"]> = Extract<HywayExpression, { kind: Kind }>;

/** What writing the start of a list needs of the writer of the expressions around it. */
interface Expressions {
  getPath(name: string): string;
  getValue(expression: HywayExpression, type: string): string;
  getCondition(expression: HywayExpression, word: "when" | "unless"): string;
}

const isStateList = (scope: HywayScope, field: string): boolean => {
  const reference = findReference(scope, field);
  return reference?.owner === "state" && typeNames.isList(reference.type);
};

/**
 * Writes the start of a list as TypeScript without copying it: a name for the start of one of
 * the state's lists is only a length, and an item put before the start of a list is one copy.
 */
export class TypeScriptParts {
  private readonly scope: HywayScope;
  private readonly expressions: Expressions;
  /** The names that stand for the start of a field, of which only the length is written. */
  private readonly parts: ReadonlyMap<string, string>;

  constructor(scope: HywayScope, expressions: Expressions) {
    this.scope = scope;
    this.expressions = expressions;
    this.parts = getKeptParts(scope, (field) => isStateList(scope, field));
  }

  /** The declaration of a name whose list is not made; null for a name that is given its value. */
  findUnmade(name: string, value: HywayExpression): string | null {
    if (!this.parts.has(name)) return null;
    return `const ${this.getLengthName(name)} = ${this.getPartLength(value)};`;
  }

  /** What holds for an `each` of the part called `name` for which `isFound` does; null for no part. */
  findSearch(list: HywayExpression, isFound: string): string | null {
    const field = list.kind === "name" ? this.parts.get(list.name) : undefined;
    if (list.kind !== "name" || field === undefined) return null;
    const isInside = `index < ${this.getLengthName(list.name)}`;
    return `${this.expressions.getPath(field)}.some((each, index) => ${isInside} && ${isFound})`;
  }

  /** An item or a list followed by a list; an item before the start of one is put there in one go. */
  getFollowed(followed: Of<"followed">): string {
    const { first, rest } = followed;
    const item = this.expressions.getValue(first, "");
    if (isJoiningLists(this.scope, followed)) {
      return `[...${item}, ...${this.expressions.getValue(rest, "")}]`;
    }
    const field = rest.kind === "name" ? this.parts.get(rest.name) : undefined;
    if (rest.kind === "name" && field !== undefined) {
      const items = this.expressions.getPath(field);
      return `getPrependedItems(${item}, ${items}, ${this.getLengthName(rest.name)})`;
    }
    if (rest.kind === "none") return `[${item}]`;
    const list = this.expressions.getValue(rest, "");
    if (rest.kind !== "without" || rest.end !== "last" || rest.list.kind !== "name") {
      return `[${item}, ...${list}]`;
    }
    const items = this.expressions.getValue(rest.list, "");
    return `getPrependedItems(${item}, ${items}, ${items}.length - 1)`;
  }

  private getLengthName(name: string): string {
    return toCamelCase(`${name} length`);
  }

  /** How many items of its field a value from the start of one holds. */
  private getPartLength(value: HywayExpression): string {
    if (value.kind === "choose") {
      const condition = this.expressions.getCondition(value.condition, "when");
      const lengths = [value.chosen, value.otherwise].map((side) => this.getPartLength(side));
      return `${condition} ? ${lengths.join(" : ")}`;
    }
    if (value.kind === "without") return `${this.getPartLength(value.list)} - 1`;
    return `${this.expressions.getValue(value, "")}.length`;
  }
}
