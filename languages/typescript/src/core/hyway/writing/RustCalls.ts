import type { HywayExpression } from "../HywayExpression.js";
import type { HywayItem } from "../HywayItem.js";
import { findFieldType } from "./findFieldType.js";
import { getCallInputs } from "./getCallInputs.js";
import { getFilledCall } from "./getFilledCall.js";
import { getFound } from "./getFound.js";
import { getRustRule } from "./getRustRule.js";
import { getTakenTypes } from "./getTakenTypes.js";
import { getTypeOf } from "./getTypeOf.js";
import type { HywayScope } from "./HywayScope.js";
import { isCollected } from "./isCollected.js";
import { isStateless } from "./isStateless.js";
import { isTakingRustIterator } from "./isTakingRustIterator.js";
import { isWrittenItem } from "./isWrittenItem.js";
import type { RustLists } from "./RustLists.js";
import type { RustNumbers } from "./RustNumbers.js";
import type { RustOwnership } from "./RustOwnership.js";
import { typeNames } from "./typeNames.js";

type Call = Omit<Extract<HywayExpression, { kind: "call" }>, "kind">;
type CallInput = ReturnType<typeof getCallInputs>[number];

/** What writing a call needs of the writer of the expressions around it. */
interface Expressions {
  readonly scope: HywayScope;
  readonly numbers: RustNumbers;
  readonly ownership: RustOwnership;
  readonly lists: RustLists;
  readonly stateName: string;
  getPath(name: string): string;
  getItemName(item: HywayItem): string;
  getTypeName(type: string): string;
  getValue(expression: HywayExpression, type: string): string;
  getFitted(expression: HywayExpression, type: string, wanted: string): string;
  getGiven(expression: HywayExpression, type: string, wanted: string): string;
  getReceiver(expression: HywayExpression): string;
  getCondition(expression: HywayExpression, word: "when" | "unless"): string;
}

/** What an export provides when it lends an item that a caller must copy to keep. */
const LENT_ITEM = "Option<&";
/** What the state goes by in the game's own methods, and in those that start a new one. */
const OWN_NAMES: ReadonlySet<string> = new Set(["self", "state"]);
/** The phrase that counts a list's items. */
const LENGTH = "length";
/** The parts of a list that may be nothing: nothing when it is, and an item when it has none. */
const OPTIONAL_PARTS: Partial<Record<string, string>> = {
  first: "and_then(|found| found.first().copied())",
  last: "and_then(|found| found.last().copied())",
  length: "map(|found| found.len())",
};

/** The last item of a list that is made here, and so made once. */
const LAST_OF_MADE = '.into_iter().next_back().expect("the list has an item")';

/** Writes calls as Rust: parts of a value, a game's own items and wrapped exports. */
export class RustCalls {
  private readonly expressions: Expressions;

  constructor(expressions: Expressions) {
    this.expressions = expressions;
  }

  /**
   * An item of a list, one of the game's own items as a method, or a wrapped export: its
   * `called as` line with each input put in by name, or a plain call.
   */
  getCall(call: Call): string {
    const { scope, stateName } = this.expressions;
    const { phrase, inputs, rules } = call;
    const part = this.findPart(phrase, inputs);
    if (part !== null) return part;
    const item = getFound(scope.items.get(phrase), `the rust export of "${phrase}"`);
    if (!isWrittenItem(item)) return this.getWrapped(item, call);
    // Only the game's own methods know its type as `Self`.
    const type = OWN_NAMES.has(stateName)
      ? "Self"
      : this.expressions.getTypeName(scope.state.phrase);
    const holder = isStateless(scope, item) ? `${type}::` : `${stateName}.`;
    const values = this.getInputs(phrase, inputs, rules).join(", ");
    return `${holder}${this.expressions.getItemName(item)}(${values})`;
  }

  /** A call's inputs as code, each where the called item's input of the same place expects it. */
  getInputs(phrase: string, inputs: Call["inputs"], rules: Call["rules"]): string[] {
    const { scope, numbers } = this.expressions;
    const item = scope.items.get(phrase);
    const taken = numbers.getTaken(phrase);
    const types = getTakenTypes(scope, phrase, { inputs, rules });
    return getCallInputs(item, inputs, rules).map((input, index) => {
      const wanted = taken[index] ?? "";
      const type = types[index] ?? "";
      if (input.kind === "rule") return getRustRule(input, type, this.expressions);
      if (isTakingRustIterator(item, index)) {
        return this.expressions.lists.getIterator(input, wanted);
      }
      const expected = item?.inputs[index];
      return item === undefined || expected === undefined || !isWrittenItem(item)
        ? this.getHanded(input, type, wanted)
        : this.getOwnHanded(item, input, { ...expected, wanted });
    });
  }

  /** A value handed to one of the game's own items: kept by it, lent to it or copied. */
  private getOwnHanded(
    item: HywayItem,
    input: HywayExpression,
    { name, type, wanted }: HywayItem["inputs"][number] & { wanted: string },
  ): string {
    const { ownership } = this.expressions;
    if (ownership.isKept(item, name)) return this.expressions.getGiven(input, type, wanted);
    const handed = this.getHanded(input, type, wanted);
    return ownership.isLent(item, { name, type }) ? ownership.getBorrowed(handed, input) : handed;
  }

  /** A value handed to a call that expects a `type`, whose numbers it takes as `wanted`. */
  private getHanded(input: HywayExpression, type: string, wanted: string): string {
    const { lists } = this.expressions;
    if (input.kind === "call" && this.isLentToChange(type)) {
      return `&mut ${this.getCall(input)}`;
    }
    if (input.kind === "each") return `${lists.getEach(input, wanted)}.collect::<Vec<_>>()`;
    if (input.kind === "those") return `${lists.getThose(input)}.collect::<Vec<_>>()`;
    if (isCollected(input)) return this.expressions.getReceiver(input);
    return typeNames.isList(type)
      ? lists.getFittedList(input, wanted)
      : this.expressions.getFitted(input, type, wanted);
  }

  /** Whether Rust takes the type as a borrow it changes, as it does a source of randomness. */
  private isLentToChange(type: string): boolean {
    const written = this.expressions.scope.items.get(type)?.wraps.rust?.writtenAs;
    return written?.startsWith("&mut ") === true;
  }

  private getWrapped(item: HywayItem, { phrase, inputs, rules }: Call): string {
    const wrapped = getFound(item.wraps.rust, `the rust export of "${phrase}"`);
    const values = this.getInputs(phrase, inputs, rules);
    const handed = getCallInputs(item, inputs, rules);
    const names = item.inputs.map((input) => input.name);
    const call =
      wrapped.calledAs === null
        ? `${wrapped.name}(${values.join(", ")})`
        : getFilledCall(
            wrapped.calledAs,
            new Map(names.map((name, index) => [name, values[index] ?? ""])),
            new Set(names.filter((_, index) => this.isBorrowed(handed[index]))),
          );
    // An export that lends its result gives a copy, so the value outlives what it was lent from.
    return wrapped.provides?.startsWith(LENT_ITEM) === true ? `${call}.copied()` : call;
  }

  private isBorrowed(input: CallInput | undefined): boolean {
    if (input === undefined || input.kind === "rule") return false;
    return this.expressions.ownership.isBorrowed(input);
  }

  /** `first of list` and `last of list`, `length of list` and a field; null for any other call. */
  private findPart(phrase: string, inputs: readonly HywayExpression[]): string | null {
    const [owner, ...others] = inputs;
    if (owner === undefined || others.length > 0) return null;
    const { lists } = this.expressions;
    if (phrase === LENGTH && owner.kind === "those") return lists.getCount(owner);
    const value = this.expressions.getReceiver(owner);
    const type = getTypeOf(this.expressions.scope, owner);
    const optionalPart = typeNames.isOptional(type) ? OPTIONAL_PARTS[phrase] : undefined;
    if (optionalPart !== undefined) return `${value}.${optionalPart}`;
    const listPart = this.findListPart(phrase, owner);
    if (listPart !== null) return listPart;
    const fieldType = findFieldType(this.expressions.scope, type, phrase);
    return fieldType === null ? null : `${value}.${phrase.replaceAll(" ", "_")}`;
  }

  /** `first of list`, `last of list` and `length of list`; null for any other call. */
  private findListPart(phrase: string, owner: HywayExpression): string | null {
    const value = this.expressions.getReceiver(owner);
    if (phrase === "first") return `${value}[0]`;
    if (phrase === LENGTH) return `${value}.len()`;
    if (phrase !== "last") return null;
    return this.expressions.lists.isMade(owner)
      ? `${value}${LAST_OF_MADE}`
      : `${value}[${value}.len() - 1]`;
  }
}
