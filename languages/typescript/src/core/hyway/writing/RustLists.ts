import type { HywayExpression } from "../HywayExpression.js";
import { getTypeOf } from "./getTypeOf.js";
import type { HywayScope } from "./HywayScope.js";
import type { RustNumbers } from "./RustNumbers.js";
import { typeNames } from "./typeNames.js";

type Of<Kind extends HywayExpression["kind"]> = Extract<HywayExpression, { kind: Kind }>;

/** What writing a list needs of the writer of the expressions around it. */
interface Expressions {
  readonly scope: HywayScope;
  readonly numbers: RustNumbers;
  getPath(name: string): string;
  getValue(expression: HywayExpression, type: string): string;
  getFitted(expression: HywayExpression, type: string, wanted: string): string;
  getCondition(expression: HywayExpression, word: "when" | "unless"): string;
}

/** Writes the lists made from other lists as Rust iterators, still to be collected. */
export class RustLists {
  private readonly expressions: Expressions;

  constructor(expressions: Expressions) {
    this.expressions = expressions;
  }

  /** One value per item of a list or whole number of a run, each a `wanted` number if it is one. */
  getEach({ name, list, value }: Of<"each">, wanted: string): string {
    const [item, made] = this.withItem(name, list, () =>
      this.expressions.getFitted(value, "", wanted),
    );
    return `${this.getItems(list)}.map(|${item}| ${made})`;
  }

  /** The items of a list, or whole numbers of a run, that a condition holds for. */
  getThose(those: Of<"those">): string {
    const [item, held] = this.getTest(those);
    return `${this.getItems(those.list)}.filter(|&${item}| ${held})`;
  }

  /** The name an item of a `those` goes by, and the condition that keeps it. */
  getTest({ name, list, condition }: Of<"those">): [string, string] {
    return this.withItem(name, list, () => this.expressions.getCondition(condition, "when"));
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
    const { scope, numbers } = this.expressions;
    scope.locals.set(name, typeNames.getItem(getTypeOf(scope, list)));
    numbers.locals.set(name, numbers.getItemType(list));
    const written: [string, Written] = [this.expressions.getPath(name), write()];
    scope.locals.delete(name);
    numbers.locals.delete(name);
    return written;
  }

  private getItems(list: HywayExpression): string {
    if (list.kind !== "range") return `${this.expressions.getValue(list, "")}.iter().copied()`;
    const from = this.expressions.getValue(list.from, "");
    return `(${from}..${this.expressions.getValue(list.to, "")})`;
  }
}
