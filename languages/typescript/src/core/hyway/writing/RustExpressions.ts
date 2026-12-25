import { toPascalCase } from "../../patterns/naming-conventions/toPascalCase.js";
import type { HywayExpression } from "../HywayExpression.js";
import type { HywayItem } from "../HywayItem.js";
import type { HywaySentence } from "../HywaySentence.js";
import type { ExpressionHandlers } from "./ExpressionHandlers.js";
import { findChoiceWord } from "./findChoiceWord.js";
import { findFieldType } from "./findFieldType.js";
import { findReference } from "./findReference.js";
import { getCallInputs } from "./getCallInputs.js";
import { getFound } from "./getFound.js";
import { getHandledExpression } from "./getHandledExpression.js";
import { getLocalWords } from "./getLocalWords.js";
import { getRustRule } from "./getRustRule.js";
import { getTypeOf } from "./getTypeOf.js";
import type { HywayScope } from "./HywayScope.js";
import { isOneRustTerm } from "./isOneRustTerm.js";
import { RustNumbers } from "./RustNumbers.js";
import { typeNames } from "./typeNames.js";

type GuardWord = NonNullable<HywaySentence["guard"]>["word"];
type Of<Kind extends HywayExpression["kind"]> = Extract<HywayExpression, { kind: Kind }>;
type Comparison = Of<"is">;

/** The methods that take the lesser and the greater of two numbers. */
const PICKS = { smaller: "min", larger: "max" };
/** What an export provides when it lends an item that a caller must copy to keep. */
const LENT_ITEM = "Option<&";
const VALUES: Readonly<Record<string, string>> = { yes: "true", no: "false", nothing: "None" };
/** The built-in types, as `languages/hyway/maps/rust.yaml` spells them; the map is not read yet. */
const TYPES: Readonly<Record<string, string>> = {
  number: "f64",
  integer: "i64",
  count: "usize",
  "yes or no": "bool",
  text: "String",
};
const PREDICATE = "?";
const EMPTY = "empty";

const toSnakeCase = (phrase: string): string => phrase.replaceAll(" ", "_");

/**
 * Writes hyway expressions as Rust, reading the state through the variable `stateName`
 * (`self` in a method) and the options through `optionsPath`.
 */
export class RustExpressions {
  /** The Rust number type of each value, which a writer adds the names it introduces to. */
  readonly numbers: RustNumbers;
  readonly scope: HywayScope;
  private readonly stateName: string;
  private readonly ownerPaths: Readonly<Record<"local" | "input" | "state" | "options", string>>;
  private readonly handlers: ExpressionHandlers<string>;

  constructor(scope: HywayScope, stateName: string, optionsPath: string) {
    this.scope = scope;
    this.numbers = new RustNumbers(scope);
    this.stateName = stateName;
    this.ownerPaths = { local: "", input: "", state: `${stateName}.`, options: `${optionsPath}.` };
    this.handlers = this.getHandlers();
  }

  getTypeName(type: string): string {
    if (typeNames.isOptional(type)) {
      return `Option<${this.getTypeName(typeNames.getPresent(type))}>`;
    }
    if (typeNames.isList(type)) return `Vec<${this.getTypeName(typeNames.getItem(type))}>`;
    return this.scope.names[type] ?? TYPES[type] ?? toPascalCase(type);
  }

  /** The name of the method a game's own item is written as. */
  getItemName(item: HywayItem): string {
    const start = item.kind === PREDICATE ? "is " : "";
    return this.scope.names[item.phrase] ?? toSnakeCase(`${start}${item.phrase}`);
  }

  getPath(name: string): string {
    const reference = getFound(findReference(this.scope, name), `the name "${name}"`);
    const words = reference.owner === "local" ? getLocalWords(name, reference.type) : name;
    return `${this.ownerPaths[reference.owner]}${toSnakeCase(words)}`;
  }

  /** A value where a `type` is expected: a choice word, yes or no, or any expression. */
  getValue(expression: HywayExpression, type: string): string {
    const word = this.findChoiceValue(expression, typeNames.getPresent(type));
    if (word !== null) return word;
    return getHandledExpression(expression, this.handlers);
  }

  private getHandlers(): ExpressionHandlers<string> {
    const getCondition = (expression: HywayExpression): string =>
      this.getCondition(expression, "when");
    return {
      name: (expression) => this.getNamed(expression.name),
      number: (expression) => expression.text,
      call: (expression) => this.getCall(expression),
      choose: (expression) => {
        const whole = getTypeOf(this.scope, expression);
        const chosen = this.getGiven(expression.chosen, whole, "");
        const otherwise = this.getGiven(expression.otherwise, whole, "");
        return `if ${getCondition(expression.condition)} { ${chosen} } else { ${otherwise} }`;
      },
      without: (expression) => this.getShortened(expression.list, expression.end),
      followed: (expression) => {
        const rest = this.getGiven(expression.rest, "", "");
        return `std::iter::once(${this.getValue(expression.first, "")}).chain(${rest}).collect()`;
      },
      is: getCondition,
      or: getCondition,
      has: getCondition,
      math: (expression) => this.getMath(expression, this.numbers.getNatural(expression)),
      negate: (expression) => `-${this.getValue(expression.value, "")}`,
      pick: (expression) => this.getPick(expression, this.numbers.getNatural(expression)),
      range: () => {
        throw new RangeError('hyway cannot write "up to" yet, but as the list of an "each"');
      },
      each: (expression) => `${this.getEach(expression, "")}.collect()`,
      make: (expression) => this.getMade(expression),
      none: () => "Vec::new()",
    };
  }

  /**
   * A value where the Rust number type `wanted` is expected: turned into it where its own
   * type is another. Sides of different types and a negated number are turned side by side
   * (into the left side's type when none is wanted), and sides of one type as a whole. A
   * number that does not fit panics; it is never cut short. "" wants no type.
   */
  getFitted(expression: HywayExpression, type: string, wanted: string): string {
    const natural = this.numbers.getNatural(expression);
    const target = wanted === "" ? natural : wanted;
    if (natural === "") return this.getValue(expression, type);
    if (expression.kind === "negate") return `-${this.getFitted(expression.value, type, target)}`;
    const isMixed = this.numbers.isMixed(expression);
    if (isMixed && expression.kind === "math") return this.getMath(expression, target);
    if (isMixed && expression.kind === "pick") return this.getPick(expression, target);
    return this.numbers.getConverted(this.getValue(expression, type), natural, target);
  }

  /** The side of a sum, product or pick as a `target`; sides of one type stay in it. */
  private getSide(whole: Of<"math" | "pick">, side: HywayExpression, target: string): string {
    return this.getFitted(side, "", this.numbers.isMixed(whole) ? target : "");
  }

  /** The lesser or greater of two numbers, as a method of the left one. */
  private getPick(expression: Of<"pick">, target: string): string {
    const left = this.getSide(expression, expression.left, target);
    const right = this.getSide(expression, expression.right, target);
    return `${isOneRustTerm(left) ? left : `(${left})`}.${PICKS[expression.end]}(${right})`;
  }

  /**
   * Two numbers worked into one. Rust's `/` and `%` round toward zero, which is rounding down
   * only where nothing is below zero, so only counts are divided down or taken modulo so far.
   */
  private getMath(expression: Of<"math">, target: string): string {
    const { operator } = expression;
    const left = this.getSide(expression, expression.left, target);
    const right = this.getSide(expression, expression.right, target);
    if (operator !== "divided down by" && operator !== "modulo") {
      return `${left} ${operator} ${right}`;
    }
    if (getTypeOf(this.scope, expression) !== typeNames.count) {
      throw new RangeError(`hyway cannot write "${operator}" in rust yet, but for two counts`);
    }
    return `${left} ${operator === "modulo" ? "%" : "/"} ${right}`;
  }

  /**
   * One value per item of a list or whole number of a run, as an iterator whose items are
   * `wanted`; the item's name holds its type meanwhile.
   */
  getEach(expression: Of<"each">, wanted: string): string {
    const { name, list, value } = expression;
    this.scope.locals.set(name, typeNames.getItem(getTypeOf(this.scope, list)));
    this.numbers.locals.set(name, this.numbers.getItemType(list));
    const item = this.getPath(name);
    const made = this.getFitted(value, "", wanted);
    this.scope.locals.delete(name);
    this.numbers.locals.delete(name);
    const items =
      list.kind === "range"
        ? `(${this.getValue(list.from, "")}..${this.getValue(list.to, "")})`
        : `${this.getValue(list, "")}.iter().copied()`;
    return `${items}.map(|${item}| ${made})`;
  }

  /** A new value of a type: the type's name with a field for each pair. */
  private getMade(expression: Of<"make">): string {
    const made = this.scope.items.get(expression.type);
    const pairs = expression.pairs.map((pair) => {
      const fieldType = findFieldType(this.scope, expression.type, pair.name) ?? "";
      const key = toSnakeCase(pair.name);
      const wanted = this.numbers.getMember(made, pair.name);
      const value = this.getFitted(pair.value, fieldType, wanted);
      return key === value ? key : `${key}: ${value}`;
    });
    return `${this.getTypeName(expression.type)} { ${pairs.join(", ")} }`;
  }

  /**
   * A value handed to something that keeps it as the Rust number type `wanted` and expects a
   * `type`: wrapped in `Some` when the type may be nothing and the value is one that is
   * there, and copied when it is a list of the state's.
   */
  getGiven(expression: HywayExpression, type: string, wanted: string): string {
    const valueType = getTypeOf(this.scope, expression);
    const isWrapped =
      typeNames.isOptional(type) &&
      valueType !== typeNames.nothing &&
      !typeNames.isOptional(valueType);
    const value = this.getFitted(expression, type, wanted);
    if (isWrapped) return `Some(${value})`;
    const owner = expression.kind === "name" ? findReference(this.scope, expression.name) : null;
    return owner?.owner === "state" && typeNames.isList(owner.type) ? `${value}.clone()` : value;
  }

  /** The condition as code that is true when it holds (`when`) or when it does not (`unless`). */
  getCondition(expression: HywayExpression, word: GuardWord): string {
    const not = word === "unless" ? "!" : "";
    if (expression.kind === "is") return this.getComparison(expression, word);
    if (expression.kind === "or") return this.getAnyOf(expression.terms, word);
    if (expression.kind !== "has") return `${not}${this.getValue(expression, "")}`;
    const itemType = typeNames.getItem(getTypeOf(this.scope, expression.list));
    const item = this.getValue(expression.item, itemType);
    return `${not}${this.getValue(expression.list, "")}.contains(&${item})`;
  }

  /** A call's inputs as code, each where the called item's input of the same place expects it. */
  getInputs(phrase: string, inputs: Of<"call">["inputs"], rules: Of<"call">["rules"]): string[] {
    const item = this.scope.items.get(phrase);
    const taken = this.numbers.getTaken(phrase);
    return getCallInputs(item, inputs, rules).map((input, index) => {
      const wanted = taken[index] ?? "";
      const type = item?.inputs[index]?.type ?? "";
      if (input.kind === "rule") return getRustRule(input, type, this);
      if (input.kind === "each") return `${this.getEach(input, wanted)}.collect::<Vec<_>>()`;
      return typeNames.isList(type)
        ? this.getFittedList(input, wanted)
        : this.getFitted(input, type, wanted);
    });
  }

  /** A list where one of `wanted` numbers is expected: a new list when its items are of another type. */
  private getFittedList(list: HywayExpression, wanted: string): string {
    const kept = this.numbers.getItemType(list);
    const items = this.getValue(list, "");
    if (kept === "" || wanted === "" || kept === wanted) return items;
    const item = this.numbers.getConverted("item", kept, wanted);
    return `${items}.iter().map(|&item| ${item}).collect::<Vec<_>>()`;
  }

  /** The variant a word of the choice called `choice` is written as; null for anything else. */
  private findChoiceValue(expression: HywayExpression, choice: string): string | null {
    const word = findChoiceWord(this.scope, expression, choice);
    if (word === null) return null;
    return `${this.getTypeName(choice)}::${word.keys.rust ?? toPascalCase(word.name)}`;
  }

  /** A word, a name in scope, or one of the game's own items that takes no input. */
  private getNamed(name: string): string {
    const value = VALUES[name];
    if (value !== undefined) return value;
    const isItem = findReference(this.scope, name) === null && this.scope.items.has(name);
    return isItem ? this.getCall({ phrase: name, inputs: [], rules: [] }) : this.getPath(name);
  }

  private getShortened(list: HywayExpression, end: "first" | "last"): string {
    const items = this.getValue(list, "");
    const kept = end === "first" ? "skip(1)" : `take(${items}.len() - 1)`;
    return `${items}.iter().${kept}.copied().collect()`;
  }

  /** `is nothing` and `is empty` as the methods that ask it; null for any other comparison. */
  private findStateCheck(expression: Comparison, word: GuardWord): string | null {
    const isNegated = word === "unless";
    const left = this.getValue(expression.left, "");
    if (getTypeOf(this.scope, expression.right) === typeNames.nothing) {
      return `${left}.${isNegated ? "is_some" : "is_none"}()`;
    }
    const isEmptiness = expression.right.kind === "name" && expression.right.name === EMPTY;
    return isEmptiness ? `${isNegated ? "!" : ""}${left}.is_empty()` : null;
  }

  /** Two values compared; when only one side may be nothing, the other is wrapped to meet it. */
  private getComparison(expression: Comparison, word: GuardWord): string {
    const check = this.findStateCheck(expression, word);
    if (check !== null) return check;
    const operator = word === "unless" ? "!=" : "==";
    const leftType = getTypeOf(this.scope, expression.left);
    const rightType = getTypeOf(this.scope, expression.right);
    const left = this.getValue(expression.left, "");
    const right = this.getValue(expression.right, leftType);
    const isLeftOptional = typeNames.isOptional(leftType);
    const isRightOptional = typeNames.isOptional(rightType);
    if (isLeftOptional === isRightOptional) return `${left} ${operator} ${right}`;
    return isLeftOptional
      ? `${left} ${operator} Some(${right})`
      : `${right} ${operator} Some(${left})`;
  }

  /** `first of list` and `last of list` as an index; null for any other call. */
  private findListItem(phrase: string, inputs: readonly HywayExpression[]): string | null {
    const [owner, ...others] = inputs;
    if (owner === undefined || others.length > 0) return null;
    const value = this.getValue(owner, "");
    if (phrase === "first") return `${value}[0]`;
    if (phrase === "last") return `${value}[${value}.len() - 1]`;
    const fieldType = findFieldType(this.scope, getTypeOf(this.scope, owner), phrase);
    return fieldType === null ? null : `${value}.${toSnakeCase(phrase)}`;
  }

  /** Several words of one choice for one value are a `matches!`; anything else is joined. */
  private getAnyOf(terms: readonly HywayExpression[], word: GuardWord): string {
    const isNegated = word === "unless";
    const [first] = terms;
    const subject = first?.kind === "is" ? first.left : null;
    const type = subject === null ? "" : getTypeOf(this.scope, subject);
    const words = terms.flatMap((term) =>
      term.kind === "is" &&
      JSON.stringify(term.left) === JSON.stringify(subject) &&
      findChoiceWord(this.scope, term.right, type) !== null
        ? [this.getValue(term.right, type)]
        : [],
    );
    if (subject === null || words.length < terms.length) {
      return terms.map((term) => this.getCondition(term, word)).join(isNegated ? " && " : " || ");
    }
    const value = this.getCondition(subject, "when");
    return `${isNegated ? "!" : ""}matches!(${value}, ${words.join(" | ")})`;
  }

  /**
   * An item of a list, one of the game's own items as a method, or a wrapped export: its
   * `called as` line with each input put in by name, or a plain call.
   */
  private getCall({ phrase, inputs, rules }: Omit<Of<"call">, "kind">): string {
    const listItem = this.findListItem(phrase, inputs);
    if (listItem !== null) return listItem;
    const item = getFound(this.scope.items.get(phrase), `the rust export of "${phrase}"`);
    const values = this.getInputs(phrase, inputs, rules);
    if (item.sentences.length > 0) {
      return `${this.stateName}.${this.getItemName(item)}(${values.join(", ")})`;
    }
    const wrapped = getFound(item.wraps.rust, `the rust export of "${phrase}"`);
    const call =
      wrapped.calledAs === null
        ? `${wrapped.name}(${values.join(", ")})`
        : item.inputs.reduce(
            (written, input, index) => written.replaceAll(`_${input.name}_`, values[index] ?? ""),
            wrapped.calledAs,
          );
    // An export that lends its result gives a copy, so the value outlives what it was lent from.
    return wrapped.provides?.startsWith(LENT_ITEM) === true ? `${call}.copied()` : call;
  }
}
