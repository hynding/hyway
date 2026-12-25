import { toPascalCase } from "../../patterns/naming-conventions/toPascalCase.js";
import type { HywayExpression } from "../HywayExpression.js";
import type { HywayItem } from "../HywayItem.js";
import type { HywaySentence } from "../HywaySentence.js";
import type { ExpressionHandlers } from "./ExpressionHandlers.js";
import { findChoiceWord } from "./findChoiceWord.js";
import { findFieldType } from "./findFieldType.js";
import { findReference } from "./findReference.js";
import { getConstantName } from "./getConstantName.js";
import { getFound } from "./getFound.js";
import { getHandledExpression } from "./getHandledExpression.js";
import { getLocalWords } from "./getLocalWords.js";
import { getTypeOf } from "./getTypeOf.js";
import type { HywayScope } from "./HywayScope.js";
import { isOneRustTerm } from "./isOneRustTerm.js";
import { itemKinds } from "./itemKinds.js";
import { RustCalls } from "./RustCalls.js";
import { RustConditions } from "./RustConditions.js";
import { RustLists } from "./RustLists.js";
import { RustNumbers } from "./RustNumbers.js";
import { RustOwnership } from "./RustOwnership.js";
import { typeNames } from "./typeNames.js";

type GuardWord = NonNullable<HywaySentence["guard"]>["word"];
type Of<Kind extends HywayExpression["kind"]> = Extract<HywayExpression, { kind: Kind }>;

/** The methods that take the lesser and the greater of two numbers. */
const PICKS = { smaller: "min", larger: "max" };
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

const toSnakeCase = (phrase: string): string => phrase.replaceAll(" ", "_");

/**
 * Writes hyway expressions as Rust, reading the state through the variable `stateName`
 * (`self` in a method) and the options through `optionsPath`.
 */
export class RustExpressions {
  /** The Rust number type of each value, which a writer adds the names it introduces to. */
  readonly numbers: RustNumbers;
  readonly scope: HywayScope;
  readonly ownership: RustOwnership;
  readonly lists: RustLists;
  readonly stateName: string;
  private readonly ownerPaths: Readonly<Record<"local" | "input" | "state" | "options", string>>;
  private readonly calls: RustCalls;
  private readonly conditions: RustConditions;
  private readonly handlers: ExpressionHandlers<string>;

  constructor(scope: HywayScope, stateName: string, optionsPath: string) {
    this.scope = scope;
    this.numbers = new RustNumbers(scope);
    this.stateName = stateName;
    this.ownerPaths = { local: "", input: "", state: `${stateName}.`, options: `${optionsPath}.` };
    this.ownership = new RustOwnership(scope);
    this.lists = new RustLists(this);
    this.calls = new RustCalls(this);
    this.conditions = new RustConditions(
      scope,
      (expression, type, wanted) => this.getFitted(expression, type, wanted),
      (expression) => this.numbers.getNatural(expression),
    );
    this.handlers = this.getHandlers();
  }

  getTypeName(type: string): string {
    if (typeNames.isOptional(type)) {
      return `Option<${this.getTypeName(typeNames.getPresent(type))}>`;
    }
    if (typeNames.isList(type)) return `Vec<${this.getTypeName(typeNames.getItem(type))}>`;
    return this.scope.names[type] ?? TYPES[type] ?? toPascalCase(type);
  }

  /** The type a game's own item takes an input as: a borrow of what is not copied nor kept. */
  getInputType(item: HywayItem, input: HywayItem["inputs"][number]): string {
    const type = this.getTypeName(input.type);
    if (!this.ownership.isLent(item, input)) return type;
    if (!typeNames.isList(input.type) || typeNames.isOptional(input.type)) return `&${type}`;
    return `&[${this.getTypeName(typeNames.getItem(input.type))}]`;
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
      call: (expression) => this.calls.getCall(expression),
      choose: (expression) => {
        const whole = getTypeOf(this.scope, expression);
        const chosen = this.getGiven(expression.chosen, whole, "");
        const otherwise = this.getGiven(expression.otherwise, whole, "");
        return `if ${getCondition(expression.condition)} { ${chosen} } else { ${otherwise} }`;
      },
      without: (expression) => `${this.lists.getShortened(expression)}.collect()`,
      followed: (expression) => {
        const rest = this.getGiven(expression.rest, "", "");
        return `std::iter::once(${this.getValue(expression.first, "")}).chain(${rest}).collect()`;
      },
      is: getCondition,
      compare: getCondition,
      not: getCondition,
      or: getCondition,
      and: getCondition,
      has: getCondition,
      math: (expression) => this.getMath(expression, this.numbers.getNatural(expression)),
      negate: (expression) => `-${this.getValue(expression.value, "")}`,
      pick: (expression) => this.getPick(expression, this.numbers.getNatural(expression)),
      range: () => {
        throw new RangeError('hyway cannot write "up to" yet, but as the list of an "each"');
      },
      each: (expression) => `${this.lists.getEach(expression, "")}.collect()`,
      those: (expression) => `${this.lists.getThose(expression)}.collect()`,
      make: ({ type, pairs }) => `${this.getTypeName(type)} { ${this.getPairs(type, pairs)} }`,
      with: (expression) => this.getChanged(expression),
      none: () => "Vec::new()",
    };
  }

  /** A value like another but for the fields the pairs name. */
  private getChanged(expression: Of<"with">): string {
    const type = getTypeOf(this.scope, expression);
    const kept = this.getGiven(expression.value, type, "");
    return `${this.getTypeName(type)} { ${this.getPairs(type, expression.pairs)}, ..${kept} }`;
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

  /** The fields of a value of a type, one for each pair. */
  private getPairs(type: string, pairs: Of<"make">["pairs"]): string {
    const made = this.scope.items.get(type);
    const fields = pairs.map((pair) => {
      const fieldType = findFieldType(this.scope, type, pair.name) ?? "";
      const key = toSnakeCase(pair.name);
      const value = this.getGiven(pair.value, fieldType, this.numbers.getMember(made, pair.name));
      return key === value ? key : `${key}: ${value}`;
    });
    return fields.join(", ");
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
    const value = this.ownership.getOwned(this.getFitted(expression, type, wanted), expression);
    return isWrapped ? `Some(${value})` : value;
  }

  /** The condition as code that is true when it holds (`when`) or when it does not (`unless`). */
  getCondition(expression: HywayExpression, word: GuardWord): string {
    return this.conditions.getCondition(expression, word);
  }

  /** A call's inputs as code, each where the called item's input of the same place expects it. */
  getInputs(phrase: string, inputs: Of<"call">["inputs"], rules: Of<"call">["rules"]): string[] {
    return this.calls.getInputs(phrase, inputs, rules);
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
    const item = findReference(this.scope, name) === null ? this.scope.items.get(name) : undefined;
    if (item === undefined) return this.getPath(name);
    if (itemKinds.isConstant(item.kind)) return getConstantName(name);
    return this.calls.getCall({ phrase: name, inputs: [], rules: [] });
  }
}
