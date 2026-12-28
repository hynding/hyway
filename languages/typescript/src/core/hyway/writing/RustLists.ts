import { toPascalCase } from "../../patterns/naming-conventions/toPascalCase.js";
import type { HywayExpression } from "../HywayExpression.js";
import { getCarriedType } from "./getCarriedType.js";
import { getFlowingNames } from "./getFlowingNames.js";
import { getKeptParts } from "./getKeptParts.js";
import { getReadNames } from "./getReadNames.js";
import { getTypeOf } from "./getTypeOf.js";
import type { HywayScope } from "./HywayScope.js";
import { isJoiningLists } from "./isJoiningLists.js";
import { isRustDeque } from "./isRustDeque.js";
import type { RustNumbers } from "./RustNumbers.js";
import type { RustOwnership } from "./RustOwnership.js";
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
  getCondition(expression: HywayExpression, word: "when" | "unless"): string;
}

/** A function handed one name and nothing else: `Self::moved(piece)`. */
const PLAIN_CALL = /^((?:\w+::)*\w+)\((\w+)\)$/;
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
      return `${this.expressions.getValue(list, "")}.contains(&${searched})`;
    }
    const part = `${this.expressions.getPath(field)}.range(..${this.getLengthName(list.name)})`;
    return `${part}.any(|each| *each == ${searched})`;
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

  /** The items of a list, as an iterator of `wanted` numbers if they are numbers. */
  getIterator(list: HywayExpression, wanted: string): string {
    if (list.kind === "each") return this.getEach(list, wanted);
    const { numbers } = this.expressions;
    const items = this.getItemsOnce(list);
    const item = numbers.getConverted("item", numbers.getItemType(list), wanted);
    return item === "item" ? items : `${items}.map(|item| ${item})`;
  }

  private getItemsOnce(list: HywayExpression): string {
    if (list.kind === "those") return this.getThose(list);
    const isFlowing = list.kind === "name" && this.flowing.has(list.name);
    return isFlowing ? this.expressions.getPath(list.name) : this.getItems(list);
  }

  /** One value per item of a list or whole number of a run, each a `wanted` number if it is one. */
  getEach({ name, list, value }: Of<"each">, wanted: string): string {
    const [item, made] = this.withItem(name, list, () =>
      this.expressions.getGiven(value, "", wanted),
    );
    const taken = getReadNames(value).includes(name) ? item : UNREAD;
    const [, called = "", handed = ""] = PLAIN_CALL.exec(made) ?? [];
    // Clippy asks for the function itself where a closure only hands its item on. A list or a
    // text is lent as a slice, which only a closure turns `&Vec<T>` and `&String` into.
    const kind = typeNames.getItem(getTypeOf(this.expressions.scope, list));
    const isSliced = typeNames.isList(kind) || kind === "text";
    if (handed === item && !isSliced) return `${this.getItems(list)}.map(${called})`;
    return `${this.getItems(list)}.map(|${taken}| ${made})`;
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
      `${this.expressions.getValue(expression.list, "")}.iter().filter_map(|event| match event {`,
      `${events}::${toPascalCase(expression.event)} { ${field}, .. } => Some(${kept}),`,
      "_ => None,",
      "})",
    ].join("\n");
  }

  /** The items of a list, or whole numbers of a run, that a condition holds for. */
  getThose(those: Of<"those">): string {
    const [item, held] = this.getTest(those);
    const kept = `${this.getItems(those.list)}.filter(|&${item}| ${held})`;
    return this.isCopied(those.list) ? kept : `${kept}.cloned()`;
  }

  /** Whether a condition holds for any or for every item of a list or whole number of a run. */
  getQuantity(search: Of<"search">): string {
    const [item, held] = this.getTest(search);
    const method = search.quantity === "any" ? "any" : "all";
    return `${this.getItems(search.list)}.${method}(|${item}| ${held})`;
  }

  /** The name an item of a `those`, `any` or `every` goes by, and its condition. */
  getTest({ name, list, condition }: Of<"those" | "search">): [string, string] {
    return this.withItem(name, list, () => this.expressions.getCondition(condition, "when"));
  }

  /** An item followed by a list, or two lists one after the other. */
  getFollowed(followed: Of<"followed">): string {
    const { first, rest } = followed;
    if (isJoiningLists(this.expressions.scope, followed)) {
      // Clippy asks for a list itself where one is chained, as `chain` goes through it anyway.
      const chained = this.isMade(rest)
        ? this.expressions.getValue(rest, "")
        : this.getOwnedItems(rest);
      return `${this.getOwnedItems(first)}.chain(${chained}).collect()`;
    }
    const [item, items] = [first, rest].map((side) => this.expressions.getGiven(side, "", ""));
    return `std::iter::once(${item ?? ""}).chain(${items ?? ""}).collect()`;
  }

  /** Whether a call makes the list anew, so that its items may be moved out of it. */
  private isMade(list: HywayExpression): boolean {
    return list.kind === "call" && !this.expressions.ownership.isCloned(list);
  }

  /** The items of a list as values to keep: copied or cloned from a list that has a name. */
  private getOwnedItems(list: HywayExpression): string {
    if (list.kind === "each" || list.kind === "those") return this.getIterator(list, "");
    if (this.isMade(list)) {
      return `${this.expressions.getValue(list, "")}.into_iter()`;
    }
    const items = this.getItems(list);
    return this.isCopied(list) ? items : `${items}.cloned()`;
  }

  /** A list less its first or its last item. */
  getShortened({ list, end }: Of<"without">): string {
    const items = this.expressions.getValue(list, "");
    const kept = end === "first" ? "skip(1)" : `take(${items}.len() - 1)`;
    return `${items}.iter().${kept}.copied()`;
  }

  /** A list where one of `wanted` numbers is expected: a new list when its items are of another type. */
  getFittedList(list: HywayExpression, wanted: string): string {
    const { numbers } = this.expressions;
    const kept = numbers.getItemType(list);
    const items = this.expressions.getValue(list, "");
    if (kept === "" || wanted === "" || kept === wanted) return items;
    const item = numbers.getConverted("item", kept, wanted);
    return `${items}.iter().map(|&item| ${item}).collect::<Vec<_>>()`;
  }

  /** The name of a list's item and what `write` writes while that name holds the item's type. */
  withItem<Written>(name: string, list: HywayExpression, write: () => Written): [string, Written] {
    const { scope, numbers, ownership } = this.expressions;
    scope.locals.set(name, typeNames.getItem(getTypeOf(scope, list)));
    numbers.locals.set(name, numbers.getItemType(list));
    if (!this.isCopied(list)) ownership.lent.add(name);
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

  private getItems(list: HywayExpression): string {
    if (list.kind !== "range") {
      const items = `${this.expressions.getValue(list, "")}.iter()`;
      return this.isCopied(list) ? `${items}.copied()` : items;
    }
    const from = this.expressions.getValue(list.from, "");
    return `(${from}..${this.expressions.getValue(list.to, "")})`;
  }
}
