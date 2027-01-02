import { toPascalCase } from "../../patterns/naming-conventions/toPascalCase.js";
import type { HywayExpression } from "../HywayExpression.js";
import { findReference } from "./findReference.js";
import { findRustHandedOn } from "./findRustHandedOn.js";
import { getCarriedType } from "./getCarriedType.js";
import { getFlowingNames } from "./getFlowingNames.js";
import { getKeptParts } from "./getKeptParts.js";
import { getReadNames } from "./getReadNames.js";
import { getTerm } from "./getTerm.js";
import { getTypeOf } from "./getTypeOf.js";
import type { HywayScope } from "./HywayScope.js";
import { isCollected } from "./isCollected.js";
import { isDrawing } from "./isDrawing.js";
import { isJoiningLists } from "./isJoiningLists.js";
import { isRustDeque } from "./isRustDeque.js";
import { itemKinds } from "./itemKinds.js";
import type { RustNumbers } from "./RustNumbers.js";
import type { RustOwnership } from "./RustOwnership.js";
import { rustNumberTypes } from "./rustNumberTypes.js";
import { typeNames } from "./typeNames.js";

type Of<Kind extends HywayExpression["kind"]> = Extract<HywayExpression, { kind: Kind }>;

/** What writing a list needs of the writer of the expressions around it. */
interface Expressions {
  readonly scope: HywayScope;
  readonly numbers: RustNumbers;
  readonly ownership: RustOwnership;
  getPath(name: string): string;
  getTypeName(type: string): string;
  getValue(expression: HywayExpression, type: string): string;
  getFitted(expression: HywayExpression, type: string, wanted: string): string;
  getGiven(expression: HywayExpression, type: string, wanted: string): string;
  getReceiver(expression: HywayExpression): string;
  getCondition(expression: HywayExpression, word: "when" | "unless"): string;
}

/** How the items of a list that lends them become values to keep. */
const CLONED = /\.cloned\(\)$/;
/** How the code of a list made item by item ends. */
const COLLECTED = /\.collect\(\)$/;
/** What a closure takes that does not read what it is handed. */
const UNREAD = "_";

const toSnakeCase = (phrase: string): string => phrase.replaceAll(" ", "_");

/** Writes the lists made from other lists as Rust iterators, still to be collected. */
export class RustLists {
  private readonly expressions: Expressions;
  /** The names that stand for a list still to be gone through. */
  private readonly flowing: ReadonlySet<string>;
  /** The names that stand for the start of a field, of which only the length is written. */
  private readonly parts: ReadonlyMap<string, string>;

  constructor(expressions: Expressions) {
    this.expressions = expressions;
    this.flowing = getFlowingNames(expressions.scope);
    const { state } = expressions.scope;
    this.parts = getKeptParts(expressions.scope, (field) => isRustDeque(state, field));
  }

  /** The declaration of a name whose list is not made; null for a name that is given its value. */
  findUnmade(name: string, value: HywayExpression): string | null {
    if (this.flowing.has(name)) {
      return `let ${toSnakeCase(name)} = ${this.getIterator(value, "")};`;
    }
    return this.parts.has(name)
      ? `let ${this.getLengthName(name)} = ${this.getPartLength(value)};`
      : null;
  }

  /** Whether a list holds an item. */
  getSearch({ list, item }: Of<"has">): string {
    const searched = this.expressions.getValue(
      item,
      typeNames.getItem(getTypeOf(this.expressions.scope, list)),
    );
    const field = list.kind === "name" ? this.parts.get(list.name) : undefined;
    if (list.kind !== "name" || field === undefined) {
      return `${this.expressions.getReceiver(list)}.contains(&${getTerm(searched)})`;
    }
    const part = `${this.expressions.getPath(field)}.range(..${this.getLengthName(list.name)})`;
    return `${part}.any(|each| *each == ${getTerm(searched)})`;
  }

  /**
   * The field called `field` set to an item followed by what it held, or by the start of it:
   * the statements that change it in place. Null for any other value.
   */
  findPutFirst(field: string, { first, rest }: Of<"followed">, itemType: string): string[] | null {
    const path = this.expressions.getPath(field);
    const pushed = `${path}.push_front(${this.expressions.getGiven(first, itemType, "")});`;
    if (rest.kind === "name" && this.parts.get(rest.name) === field) {
      return [`${path}.truncate(${this.getLengthName(rest.name)});`, pushed];
    }
    const list = rest.kind === "without" && rest.end === "last" ? rest.list : rest;
    if (list.kind !== "name" || list.name !== field) return null;
    // The item may be read from the end that is dropped, so it is dropped last.
    return rest.kind === "without" ? [pushed, `${path}.pop_back();`] : [pushed];
  }

  private getLengthName(name: string): string {
    return `${toSnakeCase(name)}_length`;
  }

  /** How many items of its field a value from the start of one holds. */
  private getPartLength(value: HywayExpression): string {
    if (value.kind === "choose") {
      const condition = this.expressions.getCondition(value.condition, "when");
      const lengths = [value.chosen, value.otherwise].map((side) => this.getPartLength(side));
      return `if ${condition} { ${lengths.join(" } else { ")} }`;
    }
    if (value.kind === "without") return `${this.getPartLength(value.list)} - 1`;
    return `${this.expressions.getValue(value, "")}.len()`;
  }

  /**
   * A list of whole numbers made anew where a list of numbers with a fraction is expected, which
   * `type` says; null for any other. Throws a RangeError for the other way round.
   */
  findTurned(list: HywayExpression, type: string): string | null {
    if (!typeNames.isList(type)) return null;
    const { numbers } = this.expressions;
    const kept = numbers.getItemType(list);
    const wanted = numbers.getKept(typeNames.getItem(type), undefined);
    if (kept === "" || wanted === "") return null;
    const isAlike = rustNumberTypes.isFractional(kept) === rustNumberTypes.isFractional(wanted);
    return isAlike ? null : `${this.getIterator(list, wanted)}.collect()`;
  }

  /** The items of a list, as an iterator of `wanted` numbers if they are numbers. */
  getIterator(list: HywayExpression, wanted: string): string {
    if (list.kind === "each") return this.getEach(list, wanted);
    const { numbers } = this.expressions;
    const items = list.kind === "those" ? this.getThose(list) : this.getItems(list);
    const item = rustNumberTypes.getConverted("item", numbers.getItemType(list), wanted);
    return item === "item" ? items : `${items}.map(|item| ${item})`;
  }

  /** One value per item of a list or whole number of a run, each a `wanted` number if it is one. */
  getEach({ name, list, value }: Of<"each">, wanted: string): string {
    const isLent = !this.isMovedOut(list);
    const [item, made] = this.withItem({ name, list, isLent }, () =>
      this.expressions.getGiven(value, "", wanted),
    );
    const taken = getReadNames(value).includes(name) ? item : UNREAD;
    const kind = typeNames.getItem(getTypeOf(this.expressions.scope, list));
    // Clippy asks for the function itself also where a closure only takes a list's length.
    const isLength = made === `${item}.len()` && isLent && typeNames.isList(kind);
    const called = isLength ? "Vec::len" : findRustHandedOn(made, item, kind);
    return `${this.getItems(list)}.map(${called ?? `|${taken}| ${made}`})`;
  }

  /** What each event of one kind among those of a list carries as one of its fields. */
  getCarried(expression: Of<"carried">): string {
    const { scope, ownership } = this.expressions;
    const type = getTypeOf(scope, expression.list);
    const field = toSnakeCase(expression.field);
    const events = this.expressions.getTypeName(typeNames.getItem(type));
    const isCopied = ownership.isCopied(getCarriedType(scope, type, expression));
    const kept = isCopied ? `*${field}` : `${field}.clone()`;
    return [
      `${this.expressions.getReceiver(expression.list)}.iter().filter_map(|event| match event {`,
      `${events}::${toPascalCase(expression.event)} { ${field}, .. } => Some(${kept}),`,
      "_ => None,",
      "})",
    ].join("\n");
  }

  /** The items of a list, or whole numbers of a run, that a condition holds for. */
  getThose(those: Of<"those">): string {
    const [item, held] = this.getTest(those);
    const isCopied = this.isCopied(those.list);
    const isMoved = this.isMovedOut(those.list);
    // `filter` lends each item: one that is copied or itself a borrow is taken from behind that.
    const taken = isCopied || !isMoved ? `&${item}` : item;
    const kept = `${this.getItems(those.list)}.filter(|${taken}| ${held})`;
    return isCopied || isMoved ? kept : `${kept}.cloned()`;
  }

  /** How many items of a list a condition holds for, which are then not kept. */
  getCount(those: Of<"those">): string {
    return `${this.getThose(those).replace(CLONED, "")}.count()`;
  }

  /** Whether a condition holds for any or for every item of a list or whole number of a run. */
  getQuantity(search: Of<"search">): string {
    const [item, held] = this.getTest(search);
    const method = search.quantity === "any" ? "any" : "all";
    return `${this.getItems(search.list)}.${method}(|${item}| ${held})`;
  }

  /** The name an item of a `those`, `any` or `every` goes by, and its condition. */
  getTest({ kind, name, list, condition }: Of<"those" | "search">): [string, string] {
    const isLent = kind === "those" || !this.isMovedOut(list);
    return this.withItem({ name, list, isLent }, () =>
      this.expressions.getCondition(condition, "when"),
    );
  }

  /** An item followed by a list, or two lists one after the other. */
  getFollowed(followed: Of<"followed">): string {
    const { first, rest } = followed;
    if (isJoiningLists(this.expressions.scope, followed)) {
      // Clippy asks for a list itself where one is chained, as `chain` goes through it anyway.
      const isWhole =
        (this.isMade(rest) && !isCollected(rest)) || this.isHandedOver(followed, rest);
      const chained = isWhole
        ? this.expressions.getValue(rest, "")
        : this.getOwnedItems(followed, rest);
      return `${this.getOwnedItems(followed, first)}.chain(${chained}).collect()`;
    }
    const item = this.expressions.getGiven(first, "", "");
    const items = isCollected(rest)
      ? this.getOwnedItems(followed, rest)
      : this.expressions.getGiven(rest, "", "");
    return `std::iter::once(${item}).chain(${items}).collect()`;
  }

  /** Whether the list is made anew where it stands, so that its items may be moved out of it. */
  isMade(list: HywayExpression): boolean {
    const { scope, ownership } = this.expressions;
    if (isCollected(list)) return true;
    if (list.kind === "call") return !ownership.isCloned(list);
    // A call that hands nothing over is only a name.
    if (list.kind !== "name" || findReference(scope, list.name) !== null) return false;
    const item = scope.items.get(list.name);
    return item !== undefined && !itemKinds.isConstant(item.kind);
  }

  private isFlowing(list: HywayExpression): boolean {
    return list.kind === "name" && this.flowing.has(list.name);
  }

  /** Whether going through the list takes its items out of it, rather than lend or copy them. */
  private isMovedOut(list: HywayExpression): boolean {
    if (this.isLending(list)) return false;
    return this.isMade(list) || this.isFlowing(list);
  }

  /** Whether the list is a `those` that hands on what the list it goes through lends it. */
  private isLending(list: HywayExpression): boolean {
    if (list.kind !== "those" || isDrawing(this.expressions.scope, list)) return false;
    return !this.isCopied(list) && !this.isMovedOut(list.list);
  }

  /** Whether the list is a name's own and nothing but this place in `whole` still reads it. */
  private isHandedOver(whole: HywayExpression, list: HywayExpression): boolean {
    if (list.kind !== "name" || this.isFlowing(list)) return false;
    const { scope, ownership } = this.expressions;
    const isLocal = findReference(scope, list.name)?.owner === "local";
    const isReadOnce = getReadNames(whole).filter((name) => name === list.name).length === 1;
    return isLocal && isReadOnce && !ownership.isCloned(list);
  }

  /** The items of a list as values to keep: copied or cloned from a list that stays. */
  private getOwnedItems(whole: HywayExpression, list: HywayExpression): string {
    if (this.isHandedOver(whole, list)) {
      return `${this.expressions.getValue(list, "")}.into_iter()`;
    }
    const items = this.getItems(list);
    return this.isCopied(list) || this.isMovedOut(list) ? items : `${items}.cloned()`;
  }

  /** A list less its first or its last item. */
  getShortened({ list, end }: Of<"without">): string {
    if (this.isMade(list)) {
      if (end === "first") return `${this.getOwnedItems(list, list)}.skip(1)`;
      throw new RangeError(
        'hyway cannot write "without its last" of a list that is made in the same line: name the list with `let` first',
      );
    }
    const items = this.expressions.getValue(list, "");
    const kept = end === "first" ? "skip(1)" : `take(${items}.len() - 1)`;
    return `${items}.iter().${kept}.${this.isCopied(list) ? "copied" : "cloned"}()`;
  }

  /** A list where one of `wanted` numbers is expected: a new list when its items are of another type. */
  getFittedList(list: HywayExpression, wanted: string): string {
    const { numbers } = this.expressions;
    const kept = numbers.getItemType(list);
    const items = this.expressions.getValue(list, "");
    if (kept === "" || wanted === "" || kept === wanted) return items;
    const item = rustNumberTypes.getConverted("item", kept, wanted);
    return `${this.expressions.getReceiver(list)}.iter().map(|&item| ${item}).collect::<Vec<_>>()`;
  }

  /** The name of a list's item and what `write` writes while that name holds the item's type. */
  withItem<Written>(
    { name, list, isLent }: { name: string; list: HywayExpression; isLent: boolean },
    write: () => Written,
  ): [string, Written] {
    const { scope, numbers, ownership } = this.expressions;
    scope.locals.set(name, typeNames.getItem(getTypeOf(scope, list)));
    numbers.locals.set(name, numbers.getItemType(list));
    if (isLent && !this.isCopied(list)) ownership.lent.add(name);
    const written: [string, Written] = [this.expressions.getPath(name), write()];
    scope.locals.delete(name);
    numbers.locals.delete(name);
    ownership.lent.delete(name);
    return written;
  }

  /** Whether the items of the list are copied as it is gone through; others are lent. */
  isCopied(list: HywayExpression): boolean {
    const { scope, ownership } = this.expressions;
    return ownership.isCopied(typeNames.getItem(getTypeOf(scope, list)));
  }

  /** The items of a list one after another: moved out of one made here, copied or lent from one that stays. */
  private getItems(list: HywayExpression): string {
    if (this.isFlowing(list)) return this.expressions.getValue(list, "");
    if (isCollected(list) && !isDrawing(this.expressions.scope, list)) {
      const items = this.expressions.getValue(list, "").replace(COLLECTED, "");
      return this.isLending(list) ? items.replace(CLONED, "") : items;
    }
    // What draws at random is made as a whole first, so that it draws in the order it is written.
    if (this.isMade(list)) return `${this.expressions.getReceiver(list)}.into_iter()`;
    if (list.kind !== "range") {
      const items = `${this.expressions.getReceiver(list)}.iter()`;
      return this.isCopied(list) ? `${items}.copied()` : items;
    }
    const from = this.expressions.getValue(list.from, "");
    return `(${from}..${this.expressions.getValue(list.to, "")})`;
  }
}
