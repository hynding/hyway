import type { HywayExpression } from "../HywayExpression.js";
import type { HywayItem } from "../HywayItem.js";
import type { ExpressionHandlers } from "./ExpressionHandlers.js";
import { findReference } from "./findReference.js";
import { getHandledExpression } from "./getHandledExpression.js";
import { getTypeOf } from "./getTypeOf.js";
import type { HywayScope } from "./HywayScope.js";
import { rustNumberTypes } from "./rustNumberTypes.js";
import { typeNames } from "./typeNames.js";

type Of<Kind extends HywayExpression["kind"]> = Extract<HywayExpression, { kind: Kind }>;

/** What Rust's `len` gives, whatever the map keeps a count in. */
const LENGTH_TYPE = "usize";
const WHOLE_DIGITS = /^-?\d+$/;
const PREDICATE = "?";
const LANGUAGE = "rust";
/** The phrases that take one item of a list. */
const ITEM_PHRASES: ReadonlySet<string> = new Set(["first", "last"]);
/** The phrase that counts a list's items. */
const LENGTH = "length";

/** The two values a number comes of: the sides worked into one, or what is chosen between. */
const getNumberSides = (expression: HywayExpression): readonly HywayExpression[] => {
  if (expression.kind === "choose") return [expression.chosen, expression.otherwise];
  const isWorked = expression.kind === "math" || expression.kind === "pick";
  return isWorked ? [expression.left, expression.right] : [];
};

/** The first type, or the second where the first is not known. */
const getEither = (first: string, second: string): string => (first === "" ? second : first);

/** Whether the expression divides one number by another, which gives a fraction of whole ones too. */
const isDivision = (expression: HywayExpression): boolean =>
  expression.kind === "math" && expression.operator === "/";

/**
 * Which Rust number type each value has, and how one is turned into another. A field, an
 * input or what an item provides has the type its language key gives (`rust: u32`), or the
 * one the map gives its hyway type; a name a sentence introduces has the type of its value.
 * A type is "" where it is not a number or is not known, as for a whole number written in digits.
 */
export class RustNumbers {
  /** The type of each name a sentence introduced. */
  readonly locals = new Map<string, string>();
  /** The type of the items of each list a sentence introduced. */
  readonly localItems = new Map<string, string>();
  private readonly scope: HywayScope;
  private readonly handlers: ExpressionHandlers<string>;

  constructor(scope: HywayScope) {
    this.scope = scope;
    this.handlers = this.getHandlers();
  }

  /** The number type a value of the hyway type `type` is kept in; `written` is its language key. */
  getKept(type: string, written: string | undefined): string {
    if (written !== undefined && rustNumberTypes.isWhole(written)) return written;
    const present = typeNames.getPresent(type);
    return typeNames.isNumber(present) ? this.scope.map.types[present] : "";
  }

  /** `getKept` for what `item` holds, takes or provides: a wrapped one keeps the map's own types. */
  private getItemKept(item: HywayItem, type: string, written: string | undefined): string {
    const present = typeNames.getPresent(type);
    const isWrapped = Object.keys(item.wraps).length > 0;
    const isOwnType = written !== undefined && rustNumberTypes.isWhole(written);
    if (!isWrapped || isOwnType || !typeNames.isNumber(present)) return this.getKept(type, written);
    return this.scope.libraryTypes[present];
  }

  /**
   * The number type of an expression as it is written with no conversion. Two sides of
   * different types take the left side's, or the one with a fraction where only one has any.
   */
  getNatural(expression: HywayExpression): string {
    return getHandledExpression(expression, this.handlers);
  }

  /** Whether the expression works numbers of different types into one, on any of its sides. */
  isMixed(expression: HywayExpression): boolean {
    const sides = getNumberSides(expression);
    const [left = "", right = ""] = sides.map((side) => this.getNatural(side));
    if (left !== "" && right !== "" && left !== right) return true;
    if (isDivision(expression) && [left, right].some(rustNumberTypes.isWhole)) return true;
    return sides.some((side) => this.isMixed(side));
  }

  /** The number type of the items of a list. */
  getItemType(list: HywayExpression): string {
    if (list.kind === "range") {
      return getEither(this.getNatural(list.to), this.getNatural(list.from));
    }
    if (list.kind === "each") return this.getEachType(list);
    if (list.kind === "those") return this.getItemType(list.list);
    if (list.kind === "name" && this.localItems.has(list.name)) {
      return this.localItems.get(list.name) ?? "";
    }
    return this.getKept(typeNames.getItem(getTypeOf(this.scope, list)), undefined);
  }

  /** The number type of the field called `name` of a shape. */
  getMember(owner: HywayItem | undefined, name: string): string {
    const field = owner?.fields.find((candidate) => candidate.name === name);
    if (owner === undefined || field === undefined) return "";
    return this.getItemKept(owner, field.type, field.keys[LANGUAGE]);
  }

  /** What an item provides to a caller. */
  getProvided(item: HywayItem | undefined): string {
    if (item === undefined || item.kind === PREDICATE) return "";
    return this.getItemKept(item, item.provides ?? "", item.providedAs[LANGUAGE]);
  }

  /**
   * The number type each input of the item called `phrase` takes, in order; for an input
   * that is a list, the type of its items.
   */
  getTaken(phrase: string): string[] {
    const item = this.scope.items.get(phrase);
    if (item === undefined) return [];
    const taking = item.wraps[LANGUAGE]?.taking ?? {};
    return item.inputs.map((input) =>
      this.getItemKept(item, typeNames.getItem(input.type), taking[input.name]),
    );
  }

  /**
   * A number written in digits where a `wanted` is expected: one with a point has one in Rust too.
   * Throws a RangeError for one with a fraction where a whole number is wanted.
   */
  getDigits(text: string, wanted: string): string {
    if (!WHOLE_DIGITS.test(text)) {
      return rustNumberTypes.getConverted(text, this.scope.map.types.number, wanted);
    }
    return rustNumberTypes.isFractional(wanted) ? `${text}.0` : text;
  }

  private getHandlers(): ExpressionHandlers<string> {
    const getShared = (first: HywayExpression, second: HywayExpression): string =>
      rustNumberTypes.getShared(this.getNatural(first), this.getNatural(second));
    const none = (): string => "";
    return {
      name: (expression) => this.getNamed(expression.name),
      call: (expression) => this.getCalled(expression),
      math: (expression) =>
        isDivision(expression)
          ? this.getKept(typeNames.number, undefined)
          : getShared(expression.left, expression.right),
      pick: ({ left, right }) => getShared(left, right),
      negate: (expression) => this.getNatural(expression.value),
      choose: ({ chosen, otherwise }) => getShared(chosen, otherwise),
      number: ({ text }) =>
        WHOLE_DIGITS.test(text) ? "" : this.getKept(typeNames.number, undefined),
      is: none,
      compare: none,
      not: none,
      or: none,
      and: none,
      has: none,
      search: none,
      without: none,
      followed: none,
      range: none,
      each: none,
      carried: none,
      found: none,
      nearest: none,
      places: none,
      those: none,
      make: none,
      with: none,
      text: none,
      playing: none,
      none,
    };
  }

  /** The type of an `each`'s values, worked out while its name holds an item of its list. */
  private getEachType(expression: Of<"each">): string {
    const { name, list, value } = expression;
    this.scope.locals.set(name, typeNames.getItem(getTypeOf(this.scope, list)));
    this.locals.set(name, this.getItemType(list));
    const type = this.getNatural(value);
    this.locals.delete(name);
    this.scope.locals.delete(name);
    return type;
  }

  private getNamed(name: string): string {
    const reference = findReference(this.scope, name);
    if (reference === null) return this.getProvided(this.scope.items.get(name));
    if (reference.owner === "local") return this.locals.get(name) ?? "";
    if (reference.owner === "input") return this.getKept(reference.type, undefined);
    const owner = reference.owner === "state" ? this.scope.state : this.scope.options;
    return this.getMember(owner, name);
  }

  /** An item of a list, a field of a value, or what a called item provides. */
  private getCalled(expression: Of<"call">): string {
    const { phrase, inputs } = expression;
    const [owner] = inputs;
    const item = this.scope.items.get(phrase);
    if (owner === undefined || inputs.length > 1) return this.getProvided(item);
    if (ITEM_PHRASES.has(phrase)) return this.getItemType(owner);
    if (phrase === LENGTH) return LENGTH_TYPE;
    const type = this.scope.items.get(typeNames.getPresent(getTypeOf(this.scope, owner)));
    const isField = type?.fields.some((field) => field.name === phrase) === true;
    return isField ? this.getMember(type, phrase) : this.getProvided(item);
  }
}
