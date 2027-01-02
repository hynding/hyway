import { toPascalCase } from "../../patterns/naming-conventions/toPascalCase.js";
import type { HywayExpression } from "../HywayExpression.js";
import type { HywayItem } from "../HywayItem.js";
import type { HywaySentence } from "../HywaySentence.js";
import { findMappedType } from "../maps/findMappedType.js";
import { findMappedValue } from "../maps/findMappedValue.js";
import { getMappedItemName } from "../maps/getMappedItemName.js";
import { getMappedOperation } from "../maps/getMappedOperation.js";
import type { ExpressionHandlers } from "./ExpressionHandlers.js";
import { findChoiceWord } from "./findChoiceWord.js";
import { findFieldType } from "./findFieldType.js";
import { findReference } from "./findReference.js";
import { getFound } from "./getFound.js";
import { getHandledExpression } from "./getHandledExpression.js";
import { getLocalWords } from "./getLocalWords.js";
import { getRustOperand } from "./getRustOperand.js";
import { getTerm } from "./getTerm.js";
import { getTypeOf } from "./getTypeOf.js";
import type { HywayScope } from "./HywayScope.js";
import { isCollected } from "./isCollected.js";
import { itemKinds } from "./itemKinds.js";
import { RustCalls } from "./RustCalls.js";
import { RustConditions } from "./RustConditions.js";
import { RustLists } from "./RustLists.js";
import { RustNumbers } from "./RustNumbers.js";
import { RustOwnership } from "./RustOwnership.js";
import { rustNumberTypes } from "./rustNumberTypes.js";
import { typeNames } from "./typeNames.js";

type GuardWord = NonNullable<HywaySentence["guard"]>["word"];
type Of<Kind extends HywayExpression["kind"]> = Extract<HywayExpression, { kind: Kind }>;

/** What refuses an expression that only a page, which is TypeScript, has had a use for. */
const getRefusing = (what: string) => (): never => {
  throw new RangeError(`hyway cannot write ${what}`);
};

/** Whether the operator works two whole numbers into a whole one by rounding down. */
const isRounded = (operator: Of<"math">["operator"]): operator is "divided down by" | "modulo" =>
  operator === "divided down by" || operator === "modulo";
/** How the code of a list made item by item ends. */
const COLLECTED = /\.collect\(\)$/;

const PAGE_ONLY = {
  text: getRefusing("a text in rust yet, but as the message of a refusal"),
  found: getRefusing('"first ... in" in rust yet'),
  nearest: getRefusing('"nearest whole of" in rust yet'),
  places: getRefusing('"to ... places" in rust yet'),
  playing: getRefusing("how long a pose plays in rust"),
};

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
    this.conditions = new RustConditions(this);
    this.handlers = this.getHandlers();
  }

  getTypeName(type: string): string {
    const { map, names } = this.scope;
    const mapped = findMappedType(type, map, (inner) => this.getTypeName(inner));
    return mapped ?? names[type] ?? map.naming.type(type);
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
    return this.scope.names[item.phrase] ?? getMappedItemName(item, this.scope.map);
  }

  getPath(name: string): string {
    const reference = getFound(findReference(this.scope, name), `the name "${name}"`);
    const words = reference.owner === "local" ? getLocalWords(name, reference.type) : name;
    return `${this.ownerPaths[reference.owner]}${toSnakeCase(words)}`;
  }

  /** The state's field called `field`, also where an input of the same name hides it. */
  getFieldPath(field: string): string {
    return `${this.ownerPaths.state}${toSnakeCase(field)}`;
  }

  /** A value where a `type` is expected: a choice word, yes or no, or any expression. */
  getValue(expression: HywayExpression, type: string): string {
    const word = this.findChoiceValue(expression, typeNames.getPresent(type));
    if (word !== null) return word;
    return getHandledExpression(expression, this.handlers);
  }

  /**
   * A value that a method is called on, a part is taken of or a sign stands before. A list made
   * item by item then says what it is collected into, as nothing it is given to does.
   */
  getReceiver(expression: HywayExpression): string {
    const code = this.getValue(expression, "");
    if (!isCollected(expression)) return getTerm(code);
    return code.replace(COLLECTED, ".collect::<Vec<_>>()");
  }

  private getHandlers(): ExpressionHandlers<string> {
    const getCondition = (expression: HywayExpression): string =>
      this.getCondition(expression, "when");
    return {
      name: (expression) => this.getNamed(expression.name),
      number: (expression) => expression.text,
      call: (expression) => this.calls.getCall(expression),
      choose: (expression) =>
        this.getChosen(
          expression,
          this.isWorkedApart(expression) ? this.numbers.getNatural(expression) : "",
        ),
      without: (expression) => `${this.lists.getShortened(expression)}.collect()`,
      followed: (expression) => this.lists.getFollowed(expression),
      is: getCondition,
      compare: getCondition,
      not: getCondition,
      or: getCondition,
      and: getCondition,
      has: getCondition,
      search: (expression) => this.lists.getQuantity(expression),
      math: (expression) => this.getMath(expression, this.numbers.getNatural(expression)),
      negate: (expression) => `-${this.getReceiver(expression.value)}`,
      pick: (expression) => this.getPick(expression, this.numbers.getNatural(expression)),
      range: () => {
        throw new RangeError('hyway cannot write "up to" yet, but as the list of an "each"');
      },
      each: (expression) => `${this.lists.getEach(expression, "")}.collect()`,
      carried: (expression) => `${this.lists.getCarried(expression)}.collect()`,
      those: (expression) => `${this.lists.getThose(expression)}.collect()`,
      make: ({ type, pairs }) => `${this.getTypeName(type)} { ${this.getPairs(type, pairs)} }`,
      with: (expression) => this.getChanged(expression),
      none: () => "Vec::new()",
      ...PAGE_ONLY,
    };
  }

  /** One of two values, each as a `target` where they are numbers of different types. */
  private getChosen(expression: Of<"choose">, target: string): string {
    const whole = getTypeOf(this.scope, expression);
    const chosen = this.getGiven(expression.chosen, whole, target);
    const otherwise = this.getGiven(expression.otherwise, whole, target);
    return `if ${this.getCondition(expression.condition, "when")} { ${chosen} } else { ${otherwise} }`;
  }

  /** A value like another but for the fields the pairs name. */
  private getChanged(expression: Of<"with">): string {
    const type = getTypeOf(this.scope, expression);
    const changed = this.getPairs(type, expression.pairs);
    const kept = this.ownership.isCloned(expression.value)
      ? this.getKeptFields(type, expression)
      : `..${this.getGiven(expression.value, type, "")}`;
    return `${this.getTypeName(type)} { ${changed}, ${kept} }`;
  }

  /** The fields no pair names, each copied on its own: what the pairs replace is then not cloned. */
  private getKeptFields(type: string, { value, pairs }: Of<"with">): string {
    const fields = this.scope.items.get(type)?.fields ?? [];
    return fields
      .filter((field) => !pairs.some((pair) => pair.name === field.name))
      .map(({ name }) => {
        const kept: HywayExpression = { kind: "call", phrase: name, inputs: [value], rules: [] };
        return `${toSnakeCase(name)}: ${this.getGiven(kept, "", "")}`;
      })
      .join(", ");
  }

  /**
   * A value where the Rust number type `wanted` is expected: turned into it where its own
   * type is another. Sides of different types and a negated number are turned side by side
   * (into the left side's type when none is wanted), and sides of one type as a whole, but for
   * whole ones that are wanted with a fraction: a difference below zero has one too. A number
   * that does not fit panics; it is never cut short. "" wants no type.
   */
  getFitted(expression: HywayExpression, type: string, wanted: string): string {
    const natural = this.numbers.getNatural(expression);
    const target = wanted === "" ? natural : wanted;
    if (expression.kind === "number") return this.numbers.getDigits(expression.text, target);
    if (natural === "") return this.getUntyped(expression, type, wanted);
    if (rustNumberTypes.isFractional(natural) && rustNumberTypes.isWhole(target)) {
      return rustNumberTypes.getConverted("", natural, target);
    }
    if (expression.kind === "negate") {
      return `-${getTerm(this.getFitted(expression.value, type, target))}`;
    }
    const mixed = this.isWorkedApart(expression, target)
      ? this.findMixed(expression, target)
      : null;
    return mixed ?? rustNumberTypes.getConverted(this.getValue(expression, type), natural, target);
  }

  /** What is no number, or is worked out of digits alone, which are of the type that is wanted. */
  private getUntyped(expression: HywayExpression, type: string, wanted: string): string {
    const fitted = wanted === "" ? null : this.findMixed(expression, wanted);
    return fitted ?? this.getValue(expression, type);
  }

  /** Whether the sides of the expression are each turned into what it is wanted as. */
  private isWorkedApart(
    expression: HywayExpression,
    target = this.numbers.getNatural(expression),
  ): boolean {
    return rustNumberTypes.isFractional(target) || this.numbers.isMixed(expression);
  }

  /**
   * Two numbers worked into one `target`, each turned into it first; null for any other value, and
   * for what is rounded down, which is worked out in whole numbers.
   */
  private findMixed(expression: HywayExpression, target: string): string | null {
    if (expression.kind === "math") {
      const isWhole = isRounded(expression.operator) && rustNumberTypes.isFractional(target);
      return isWhole ? null : this.getMath(expression, target);
    }
    if (expression.kind === "pick") return this.getPick(expression, target);
    return expression.kind === "choose" ? this.getChosen(expression, target) : null;
  }

  /** The side of a sum, product or pick as a `target`; sides of one type stay in it. */
  private getSide(whole: Of<"math" | "pick">, side: HywayExpression, target: string): string {
    // Digits have no number type of their own, also where one of two is chosen.
    const isFitted =
      this.numbers.getNatural(side) === "" || this.isWorkedApart(whole, target);
    return this.getFitted(side, "", isFitted ? target : "");
  }

  /** The lesser or greater of two numbers, as a method of the left one. */
  private getPick(expression: Of<"pick">, target: string): string {
    const a = getTerm(this.getSide(expression, expression.left, target));
    const b = this.getSide(expression, expression.right, target);
    return getMappedOperation(this.scope.map, `${expression.end} of {a} and {b}`, { a, b });
  }

  /**
   * Two numbers worked into one. Rust's `/` and `%` round toward zero, which is rounding down
   * only where nothing is below zero, so only counts are divided down or taken modulo so far.
   */
  private getMath(expression: Of<"math">, target: string): string {
    const { operator } = expression;
    const [left = "", right = ""] = [expression.left, expression.right].map((side) =>
      getRustOperand(this.getSide(expression, side, target), expression, side),
    );
    if (!isRounded(operator)) {
      return `${left} ${operator} ${right}`;
    }
    if (getTypeOf(this.scope, expression) !== typeNames.count) {
      throw new RangeError(`hyway cannot write "${operator}" in rust yet, but for two counts`);
    }
    return getMappedOperation(this.scope.map, `{a} ${operator} {b}`, { a: left, b: right });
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
    const value =
      this.lists.findTurned(expression, typeNames.getPresent(type)) ??
      this.ownership.getOwned(this.getFitted(expression, type, wanted), expression);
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
    const value = findMappedValue(name, this.scope.map);
    if (value !== null) return value;
    const item = findReference(this.scope, name) === null ? this.scope.items.get(name) : undefined;
    if (item === undefined) return this.getPath(name);
    if (itemKinds.isConstant(item.kind)) return this.scope.map.naming.constant(name);
    return this.calls.getCall({ phrase: name, inputs: [], rules: [] });
  }
}
