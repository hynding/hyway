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
/** The wrapping that takes the item at a place of a list, which Rust writes as an index. */
const PLACED_ITEM = "required item";

const getFields = (item: HywayItem): readonly HywayField[] =>
  item.fields.flatMap((field) => (field.fields.length > 0 ? field.fields : [field]));

/**
 * What Rust code owns and what it borrows. A value that is copied bit by bit (a number, a
 * choice, a point) goes anywhere as it is. Any other (a list, a text, a shape that holds one)
 * is borrowed by the items that take it, and cloned where something keeps a value that stays
 * where it was: in the state, in another value or behind a borrow.
 */
export class RustOwnership {
  /** The names a sentence introduced for a value that stays in the list it is an item of. */
  readonly lent = new Set<string>();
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

  /**
   * Whether the expression is an item of a list that stays as it is while the item is written, so
   * that the item is lent to a name of its own rather than cloned.
   */
  isLendable(expression: HywayExpression): boolean {
    if (expression.kind !== "call" || expression.phrase !== PLACED_ITEM) return false;
    const [list] = expression.inputs;
    if (list === undefined || this.isCopied(getTypeOf(this.scope, expression))) return false;
    return this.isUnchanging(list);
  }

  /**
   * Whether the expression is an input or a name of this item's, the state of an item that does not
   * change it, or a field of one of these.
   */
  private isUnchanging(expression: HywayExpression): boolean {
    if (expression.kind === "call") {
      const [holder] = expression.inputs;
      return holder !== undefined && this.isPart(expression) && this.isUnchanging(holder);
    }
    if (expression.kind !== "name") return false;
    const owner = findReference(this.scope, expression.name)?.owner;
    if (owner === "local" || owner === "input") return true;
    return owner === "state" && !itemKinds.isStateful(this.scope.item.kind);
  }

  /** Whether the expression is an input the item being written has borrowed, or a name lent a value. */
  isBorrowed(expression: HywayExpression): boolean {
    if (expression.kind !== "name") return false;
    const { item } = this.scope;
    const reference = findReference(this.scope, expression.name);
    if (reference?.owner === "local") return this.lent.has(expression.name);
    const input = item.inputs.find(({ name }) => name === expression.name);
    return reference?.owner === "input" && input !== undefined && this.isLent(item, input);
  }

  /** `code` as a borrow of the value it stands for. */
  getBorrowed(code: string, expression: HywayExpression): string {
    return this.isBorrowed(expression) ? code : `&${code}`;
  }

  /** Whether a value to keep must be cloned: what the expression stands for stays where it is. */
  isCloned(expression: HywayExpression): boolean {
    return this.isStaying(expression) && !this.isCopied(getTypeOf(this.scope, expression));
  }

  /** `code` as a value to keep: cloned when what it stands for stays where it is. */
  getOwned(code: string, expression: HywayExpression): string {
    const type = getTypeOf(this.scope, expression);
    if (!this.isCloned(expression)) return code;
    // A borrowed list is a slice, whose clone would be another borrow.
    return this.isBorrowed(expression) && typeNames.isList(type)
      ? `${code}.to_vec()`
      : `${code}.clone()`;
  }

  /** Whether the expression names a value held by the state, by another value or behind a borrow. */
  private isStaying(expression: HywayExpression): boolean {
    if (expression.kind === "name") {
      const owner = findReference(this.scope, expression.name)?.owner;
      if (owner === "input" && this.isTaken(expression.name)) return true;
      return owner === "state" || owner === "options" || this.isBorrowed(expression);
    }
    if (expression.kind !== "call") return false;
    return expression.phrase === PLACED_ITEM || this.isPart(expression);
  }

  /**
   * Whether the input goes to the field of its name in the state this item builds, whatever else
   * is made of it. An item that begins with another creation hands the input on instead.
   */
  private isTaken(name: string): boolean {
    const { item } = this.scope;
    return this.isKept(item, name) && item.sentences.every(({ kind }) => kind !== "do");
  }

  /** Whether the call takes the first or last item of a list, or a field of a value. */
  private isPart({ phrase, inputs }: Extract<HywayExpression, { kind: "call" }>): boolean {
    const [holder, ...others] = inputs;
    if (holder === undefined || others.length > 0) return false;
    const type = getTypeOf(this.scope, holder);
    const isItem = ITEM_PHRASES.has(phrase) && !typeNames.isOptional(type);
    return isItem || findFieldType(this.scope, type, phrase) !== null;
  }
}
