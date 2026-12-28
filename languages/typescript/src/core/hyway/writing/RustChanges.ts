import type { HywayExpression } from "../HywayExpression.js";
import type { HywaySentence } from "../HywaySentence.js";
import { getChange } from "./getChange.js";
import type { HywayChange } from "./HywayChange.js";
import { isRustDeque } from "./isRustDeque.js";
import type { RustExpressions } from "./RustExpressions.js";
import { typeNames } from "./typeNames.js";

type Change = Extract<HywaySentence, { kind: "add" | "set" }>;

const DEQUE = "VecDeque";
const CLONED = /^(.+)\.clone\(\)$/;
/** The operators a number is worked with in place. */
const IN_PLACE: ReadonlySet<string> = new Set(["+", "-", "*"]);
/** A method of the state, which borrows all of it. */
const METHOD = /\bself\.\w+\(/;

/** Writes the changes an item makes to the state's fields as Rust. */
export class RustChanges {
  private readonly expressions: RustExpressions;

  constructor(expressions: RustExpressions) {
    this.expressions = expressions;
  }

  /** The value a new state's field starts with; an empty list is its collection's own. */
  getFirstValue(sentence: Change): string {
    const change = getChange(this.expressions.scope, sentence);
    if (change.value.kind === "none" && this.isDeque(change.field)) return `${DEQUE}::new()`;
    return this.getAssigned(change);
  }

  /** The statements that change a field in place. */
  getStatements(sentence: Change): string[] {
    const change = getChange(this.expressions.scope, sentence);
    const { field, value } = change;
    const putFirst =
      value.kind === "followed" && this.isDeque(field)
        ? this.expressions.lists.findPutFirst(field, value, typeNames.getItem(change.type))
        : null;
    return putFirst ?? [this.getStatement(change)];
  }

  private getStatement(change: HywayChange): string {
    const path = this.expressions.getFieldPath(change.field);
    const { value } = change;
    if (change.kind === "append") {
      const item = this.expressions.getGiven(value, change.type, "");
      return `${path}.${this.getEndMethod(change.field, "push", "last")}(${item});`;
    }
    if (change.kind === "increase") {
      return `${path} += ${this.expressions.getFitted(value, change.type, this.getKept(change))};`;
    }
    const inPlace = this.findInPlace(change, path);
    if (inPlace !== null) return inPlace;
    const given = this.getAssigned(change);
    // A list cloned over another reuses the room the other has.
    const [, cloned = ""] = CLONED.exec(given) ?? [];
    return cloned === "" ? `${path} = ${given};` : `${path}.clone_from(&${cloned});`;
  }

  /**
   * A field set to itself less some of its items drops them, and a number set to itself worked
   * with another is worked in place; null for any other change.
   */
  private findInPlace(change: HywayChange, path: string): string | null {
    const { field, value } = change;
    if (value.kind === "math") return this.findWorked(change, value, path);
    if (value.kind !== "without" && value.kind !== "those") return null;
    if (value.list.kind !== "name" || value.list.name !== field) return null;
    if (value.kind === "without") {
      return `${path}.${this.getEndMethod(field, "pop", value.end)}();`;
    }
    const [item, held] = this.expressions.lists.getTest(value);
    const taken = this.expressions.lists.isCopied(value.list) ? `&${item}` : item;
    return METHOD.test(held) ? null : `${path}.retain(|${taken}| ${held});`;
  }

  /** `path -= other` for a field set to itself less another number, and so for a sum or product. */
  private findWorked(
    change: HywayChange,
    { left, operator, right }: Extract<HywayExpression, { kind: "math" }>,
    path: string,
  ): string | null {
    const isOwn = left.kind === "name" && this.expressions.getValue(left, "") === path;
    if (!isOwn || !IN_PLACE.has(operator)) return null;
    return `${path} ${operator}= ${this.expressions.getFitted(right, change.type, this.getKept(change))};`;
  }

  private getAssigned(change: HywayChange): string {
    const given = this.expressions.getGiven(change.value, change.type, this.getKept(change));
    return change.isOptional ? `Some(${given})` : given;
  }

  /** The Rust number type the state keeps the changed field in. */
  private getKept(change: HywayChange): string {
    const { numbers, scope } = this.expressions;
    return numbers.getMember(scope.state, change.field);
  }

  private isDeque(field: string): boolean {
    return isRustDeque(this.expressions.scope.state, field);
  }

  /** How the field's collection adds or drops an item at one of its ends. */
  private getEndMethod(field: string, verb: "push" | "pop", end: "first" | "last"): string {
    if (this.isDeque(field)) return `${verb}_${end === "first" ? "front" : "back"}`;
    if (end === "last") return verb;
    throw new RangeError(`hyway cannot ${verb} the first of "${field}" yet: it is not a deque`);
  }
}
