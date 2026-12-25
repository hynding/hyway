import type { HywayExpression } from "../HywayExpression.js";
import type { HywayField } from "../HywayField.js";
import type { HywayItem } from "../HywayItem.js";
import { findFieldType } from "./findFieldType.js";
import { findReference } from "./findReference.js";
import { getTypeOf } from "./getTypeOf.js";
import type { HywayScope } from "./HywayScope.js";
import { itemKinds } from "./itemKinds.js";
import { typeNames } from "./typeNames.js";

const TEXT = "text";
/** The phrases that take one item of a list, which stays in the list. */
const ITEM_PHRASES: ReadonlySet<string> = new Set(["first", "last"]);

const getFields = (item: HywayItem): readonly HywayField[] =>
  item.fields.flatMap((field) => (field.fields.length > 0 ? field.fields : [field]));

/**
 * What Rust code owns and what it borrows. A value that is copied bit by bit (a number, a
 * choice, a point) goes anywhere as it is. Any other (a list, a text, a shape that holds one)
 * is borrowed by the items that take it, and cloned where something keeps a value that stays
 * where it was: in the state, in another value or behind a borrow.
 */
export class RustOwnership {
  private readonly scope: HywayScope;

  constructor(scope: HywayScope) {
    this.scope = scope;
  }

  /** Whether a value of the type is copied bit by bit. */
  isCopied(type: string): boolean {
    const present = typeNames.getPresent(type);
    if (typeNames.isList(present) || present === TEXT) return false;
    const item = this.scope.items.get(present);
    if (item === undefined || Object.keys(item.wraps).length > 0) return true;
    return getFields(item).every((field) => field.type === "" || this.isCopied(field.type));
  }

  /** Whether `item` takes its input as its own: a creation does, for a field of its new state. */
  isKept(item: HywayItem, name: string): boolean {
    if (!itemKinds.isCreation(item.kind)) return false;
    const isSet = item.sentences.some((other) => other.kind === "set" && other.field === name);
    return !isSet && this.scope.state.fields.some((field) => field.name === name);
  }

  /** Whether one of the game's own items borrows what it takes as its input of this name and type. */
  isLent(item: HywayItem, input: { readonly name: string; readonly type: string }): boolean {
    return !this.isCopied(input.type) && !this.isKept(item, input.name);
  }

  /** Whether the expression is an input the item being written has borrowed. */
  isBorrowed(expression: HywayExpression): boolean {
    if (expression.kind !== "name") return false;
    const { item } = this.scope;
    const reference = findReference(this.scope, expression.name);
    const input = item.inputs.find(({ name }) => name === expression.name);
    return reference?.owner === "input" && input !== undefined && this.isLent(item, input);
  }

  /** `code` as a borrow of the value it stands for. */
  getBorrowed(code: string, expression: HywayExpression): string {
    return this.isBorrowed(expression) ? code : `&${code}`;
  }

  /** `code` as a value to keep: cloned when what it stands for stays where it is. */
  getOwned(code: string, expression: HywayExpression): string {
    const type = getTypeOf(this.scope, expression);
    if (!this.isStaying(expression) || this.isCopied(type)) return code;
    // A borrowed list is a slice, whose clone would be another borrow.
    return this.isBorrowed(expression) && typeNames.isList(type)
      ? `${code}.to_vec()`
      : `${code}.clone()`;
  }

  /** Whether the expression names a value held by the state, by another value or behind a borrow. */
  private isStaying(expression: HywayExpression): boolean {
    if (expression.kind === "name") {
      const owner = findReference(this.scope, expression.name)?.owner;
      return owner === "state" || owner === "options" || this.isBorrowed(expression);
    }
    if (expression.kind !== "call" || expression.inputs.length !== 1) return false;
    const [holder] = expression.inputs;
    if (holder === undefined) return false;
    const type = getTypeOf(this.scope, holder);
    const isItem = ITEM_PHRASES.has(expression.phrase) && !typeNames.isOptional(type);
    return isItem || findFieldType(this.scope, type, expression.phrase) !== null;
  }
}
