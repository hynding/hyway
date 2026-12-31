import { toCamelCase } from "../../patterns/naming-conventions/toCamelCase.js";
import type { HywayExpression } from "../HywayExpression.js";
import type { HywayItem } from "../HywayItem.js";
import type { HywayRule } from "../HywayRule.js";
import type { HywaySentence } from "../HywaySentence.js";
import { findMappedType } from "../maps/findMappedType.js";
import { findMappedValue } from "../maps/findMappedValue.js";
import { getMappedItemName } from "../maps/getMappedItemName.js";
import { getMappedOperation } from "../maps/getMappedOperation.js";
import type { ExpressionHandlers } from "./ExpressionHandlers.js";
import { findChoiceWord } from "./findChoiceWord.js";
import { findFieldType } from "./findFieldType.js";
import { findReference } from "./findReference.js";
import { getCallInputs } from "./getCallInputs.js";
import { getFound } from "./getFound.js";
import { getFilledCall } from "./getFilledCall.js";
import { getHandledExpression } from "./getHandledExpression.js";
import { getLocalWords } from "./getLocalWords.js";
import { getPicturePath } from "./getPicturePath.js";
import { getReadNames } from "./getReadNames.js";
import { getRuleShape } from "./getRuleShape.js";
import { getSizedPicture } from "./getSizedPicture.js";
import { getTakenTypes } from "./getTakenTypes.js";
import { getTerm } from "./getTerm.js";
import { getTypeOf } from "./getTypeOf.js";
import { getTypeScriptOperand } from "./getTypeScriptOperand.js";
import { getTypeScriptPose } from "./getTypeScriptPose.js";
import { getTypeScriptText } from "./getTypeScriptText.js";
import type { HywayScope } from "./HywayScope.js";
import { isOneTerm } from "./isOneTerm.js";
import { isPath } from "./isPath.js";
import { isStateless } from "./isStateless.js";
import { isWrittenItem } from "./isWrittenItem.js";
import { itemKinds } from "./itemKinds.js";
import { TypeScriptConditions } from "./TypeScriptConditions.js";
import { TypeScriptParts } from "./TypeScriptParts.js";
import { typeNames } from "./typeNames.js";

type GuardWord = NonNullable<HywaySentence["guard"]>["word"];
type Of<Kind extends HywayExpression["kind"]> = Extract<HywayExpression, { kind: Kind }>;

/** What `slice` takes to leave out one end of a list. */
const SLICES = { first: "1", last: "0, -1" };
/** The methods that say whether a condition holds for some or all of a list's items. */
const SEARCHES = { any: "some", every: "every" };
/** The kind of a choice, whose words are texts in TypeScript. */
const CHOICE = "|";
/** The phrase that counts a list's items. */
const LENGTH = "length";
/** The parts of a list that may be nothing: nothing when it is, and an item when it has none. */
const OPTIONAL_PARTS: Partial<Record<string, string>> = {
  first: "[0]",
  last: "at(-1)",
  length: LENGTH,
};
/** The values written as an object, which an arrow function gives in parentheses. */
const OBJECT_KINDS: ReadonlySet<string> = new Set(["make", "with"]);
/**
 * Writes hyway expressions as TypeScript, reading the state through the variable `stateName`
 * and the options through `optionsPath`.
 */
export class TypeScriptExpressions {
  private readonly scope: HywayScope;
  private readonly stateName: string;
  private readonly optionsPath: string;
  private readonly parts: TypeScriptParts;
  private readonly conditions: TypeScriptConditions;
  /** The names that stand for what another name already holds. */
  private readonly aliases = new Map<string, string>();

  constructor(scope: HywayScope, stateName: string, optionsPath: string) {
    this.scope = scope;
    this.stateName = stateName;
    this.optionsPath = optionsPath;
    this.parts = new TypeScriptParts(scope, this);
    this.conditions = new TypeScriptConditions(scope, this.parts, (expression, type) =>
      this.getValue(expression, type),
    );
  }

  getTypeName(type: string): string {
    const { map, names } = this.scope;
    const mapped = findMappedType(type, map, (inner) => this.getTypeName(inner));
    return mapped ?? names[type] ?? map.naming.type(type);
  }

  /** The name of the function a game's own item is written as. */
  getItemName(item: HywayItem): string {
    return this.scope.names[item.phrase] ?? getMappedItemName(item, this.scope.map);
  }

  /** Lets `name` stand for what `path` already holds, or for itself again when that is null. */
  setAlias(name: string, path: string | null): void {
    if (path === null) this.aliases.delete(name);
    else this.aliases.set(name, path);
  }

  getPath(name: string): string {
    const alias = this.aliases.get(name);
    if (alias !== undefined) return alias;
    const reference = getFound(findReference(this.scope, name), `the name "${name}"`);
    if (reference.owner === "local") return toCamelCase(getLocalWords(name, reference.type));
    if (reference.owner === "input") return toCamelCase(name);
    const owner = reference.owner === "state" ? this.stateName : this.optionsPath;
    return `${owner}.${toCamelCase(name)}`;
  }

  /** A name given a value, whose type it holds from here on; only a length for the start of a list. */
  getDeclaration(name: string, value: HywayExpression): string {
    const made = this.getValue(value, "");
    this.scope.locals.set(name, getTypeOf(this.scope, value));
    const type = this.isMadeOfWords(value) ? `: ${this.getTypeName(value.type)}` : "";
    return this.parts.findUnmade(name, value) ?? `const ${this.getPath(name)}${type} = ${made};`;
  }

  /** Whether a new value has a choice's word in it, which on its own TypeScript takes for any text. */
  private isMadeOfWords(value: HywayExpression): value is Of<"make"> {
    return (
      value.kind === "make" &&
      value.pairs.some((pair) => {
        const type = findFieldType(this.scope, value.type, pair.name) ?? "";
        return findChoiceWord(this.scope, pair.value, typeNames.getPresent(type)) !== null;
      })
    );
  }

  /** A value where a `type` is expected: one of the type's choice words, or any expression. */
  getValue(expression: HywayExpression, type: string): string {
    const word = findChoiceWord(this.scope, expression, typeNames.getPresent(type));
    if (word !== null) return `"${toCamelCase(word.name)}"`;
    return getHandledExpression(expression, this.getHandlers(type));
  }

  /** A value that a method is called on, a part is taken of or a sign stands before. */
  getReceiver(expression: HywayExpression): string {
    return getTerm(this.getValue(expression, ""));
  }

  private getHandlers(type: string): ExpressionHandlers<string> {
    const getCondition = (expression: HywayExpression): string =>
      this.getCondition(expression, "when");
    return {
      name: (expression) => this.getNamed(expression.name),
      number: (expression) => expression.text,
      call: (expression) => this.getCall(expression),
      choose: ({ condition, chosen, otherwise }) =>
        `${getCondition(condition)} ? ${this.getValue(chosen, type)} : ${this.getValue(otherwise, type)}`,
      without: (expression) =>
        `${this.getReceiver(expression.list)}.slice(${SLICES[expression.end]})`,
      followed: (expression) => this.parts.getFollowed(expression),
      is: getCondition,
      compare: getCondition,
      not: getCondition,
      or: getCondition,
      and: getCondition,
      has: getCondition,
      search: (expression) => this.getKept(expression, SEARCHES[expression.quantity]),
      math: (expression) => this.getMath(expression),
      negate: (expression) => `-${this.getReceiver(expression.value)}`,
      pick: (expression) => this.getPicked(expression),
      range: () => {
        throw new RangeError('hyway cannot write "up to" yet, but as the list of an "each"');
      },
      each: (expression) => this.getEach(expression),
      carried: (expression) => this.getCarried(expression),
      found: (expression) => this.getFirst(expression),
      nearest: ({ value }) => `Math.round(${this.getValue(value, "")})`,
      places: (expression) => this.getRounded(expression),
      those: (expression) => this.getKept(expression, "filter"),
      make: (expression) => `{ ${this.getPairs(expression.type, expression.pairs)} }`,
      with: (expression) => this.getChanged(expression),
      none: () => "[]",
      text: (expression) => this.getText(expression),
      playing: (expression) => this.getPoseLength(expression),
    };
  }

  /** How many ticks a pose of one of the page's pictures plays for. */
  private getPoseLength({ pose, picture }: Of<"playing">): string {
    const sized = getSizedPicture(this.scope, picture);
    const said = getTypeScriptPose({ scope: this.scope, expressions: this }, pose, [sized]);
    return `getPoseTicks(${getPicturePath(picture)}, ${said})`;
  }

  /** The lesser or greater of two numbers. */
  private getPicked({ end, left, right }: Of<"pick">): string {
    const [a, b] = [this.getValue(left, ""), this.getValue(right, "")];
    return getMappedOperation(this.scope.map, `${end} of {a} and {b}`, { a, b });
  }

  /** A number written with so many decimals. */
  private getRounded({ value, places }: Of<"places">): string {
    const number = this.getValue(value, "");
    const isTerm = (value.kind === "name" || value.kind === "call") && isOneTerm(number);
    return `${isTerm ? number : `(${number})`}.toFixed(${places})`;
  }

  /**
   * A text with its values in place, those of a list with a space between them; one that is
   * another text, a choice's word or a list and nothing else is that alone.
   */
  private getText({ parts }: Of<"text">): string {
    const getPart = (expression: HywayExpression, type: string): string => {
      const value = this.getValue(expression, type);
      return typeNames.isList(getTypeOf(this.scope, expression))
        ? `${getTerm(value)}.join(" ")`
        : value;
    };
    const [only] = parts;
    if (parts.length === 1 && typeof only === "object") {
      const type = getTypeOf(this.scope, only);
      const isWord = this.scope.items.get(type)?.kind === CHOICE;
      if (isWord || type === typeNames.text || typeNames.isList(type)) return getPart(only, "");
    }
    return getTypeScriptText(parts, getPart);
  }

  /** The first event of one kind, or nothing. */
  private getFirst(expression: Of<"found">): string {
    // Its type is what refuses an event the game does not have.
    getTypeOf(this.scope, expression);
    const { list, event } = expression;
    return `${this.getReceiver(list)}.find((event) => event.type === "${toCamelCase(event)}") ?? null`;
  }

  /** What each event of one kind carried in a field, as a list. */
  private getCarried(expression: Of<"carried">): string {
    // Its type is what refuses an event the game does not have, or a field that is not the event's.
    getTypeOf(this.scope, expression);
    const { list, event, field } = expression;
    const kept = `event.type === "${toCamelCase(event)}" ? [event.${toCamelCase(field)}] : []`;
    return `${this.getReceiver(list)}.flatMap((event) => (${kept}))`;
  }

  /** A value like another but for the fields the pairs name. */
  private getChanged(expression: Of<"with">): string {
    const pairs = this.getPairs(getTypeOf(this.scope, expression), expression.pairs);
    return `{ ...${this.getReceiver(expression.value)}, ${pairs} }`;
  }

  private getMath(expression: Of<"math">): string {
    const { operator } = expression;
    const [a = "", b = ""] = [expression.left, expression.right].map((side) =>
      getTypeScriptOperand(this.getValue(side, ""), expression, side),
    );
    if (operator !== "divided down by" && operator !== "modulo") return `${a} ${operator} ${b}`;
    return getMappedOperation(this.scope.map, `{a} ${operator} {b}`, { a, b });
  }

  /**
   * A list made from another with `map`, or from the whole numbers below a count with
   * `getCountedItems`. The item's name holds its type while the value is written.
   */
  private getEach(expression: Of<"each">): string {
    const { name, list, value } = expression;
    const itemType = typeNames.getItem(getTypeOf(this.scope, list));
    this.scope.locals.set(name, itemType);
    const item = this.getPath(name);
    const made = this.getValue(value, "");
    this.scope.locals.delete(name);
    const body = OBJECT_KINDS.has(value.kind) ? `(${made})` : made;
    const isRead = getReadNames(value).includes(name);
    const taken = isRead ? item : "";
    if (list.kind === "range") return this.getNumbered(list, taken, body);
    return `${this.getReceiver(list)}.map((${taken}) => ${body})`;
  }

  /** A list with what `body` makes of each whole number of a run, which `taken` names. */
  private getNumbered({ from, to }: Of<"range">, taken: string, body: string): string {
    if (from.kind !== "number" || from.text !== "0") {
      throw new RangeError('hyway cannot write "up to" yet, but from 0');
    }
    return `getCountedItems(${this.getValue(to, "")}, (${taken}) => ${body})`;
  }

  /**
   * What the list's `method` makes of a condition, while the item's name holds its type. The
   * whole numbers of a run are listed first.
   */
  private getKept({ name, list, condition }: Of<"those" | "search">, method: string): string {
    this.scope.locals.set(name, typeNames.getItem(getTypeOf(this.scope, list)));
    const item = this.getPath(name);
    const held = this.getCondition(condition, "when");
    this.scope.locals.delete(name);
    const items =
      list.kind === "range" ? this.getNumbered(list, item, item) : this.getReceiver(list);
    return `${items}.${method}((${item}) => ${held})`;
  }

  /** The keys of an object of a type, one for each pair. */
  private getPairs(type: string, pairs: Of<"make">["pairs"]): string {
    const keys = pairs.map((pair) => {
      const fieldType = findFieldType(this.scope, type, pair.name) ?? "";
      const key = toCamelCase(pair.name);
      const value = this.getValue(pair.value, fieldType);
      return key === value ? key : `${key}: ${value}`;
    });
    return keys.join(", ");
  }

  /** The condition as code that is true when it holds (`when`) or when it does not (`unless`). */
  getCondition(expression: HywayExpression, word: GuardWord): string {
    return this.conditions.getCondition(expression, word);
  }

  /** A call's inputs as code, each where the called item's input of the same place expects it. */
  getInputs(phrase: string, inputs: Of<"call">["inputs"], rules: Of<"call">["rules"]): string[] {
    const types = getTakenTypes(this.scope, phrase, { inputs, rules });
    return getCallInputs(this.scope.items.get(phrase), inputs, rules).map((input, index) => {
      const type = types[index] ?? "";
      return input.kind === "rule" ? this.getRule(input, type) : this.getValue(input, type);
    });
  }

  /** A rule as an arrow function. The names it gives hold their types while its value is written. */
  private getRule(rule: HywayRule, type: string): string {
    const { items, provides } = getRuleShape(rule, type);
    for (const item of items) this.scope.locals.set(item.name, item.type);
    const names = items.map((item) => this.getPath(item.name)).join(", ");
    const value =
      rule.word === null
        ? this.getValue(rule.value, provides)
        : this.getCondition(rule.value, rule.word);
    for (const item of items) this.scope.locals.delete(item.name);
    return `(${names}) => ${OBJECT_KINDS.has(rule.value.kind) ? `(${value})` : value}`;
  }

  /** A word, a name in scope, or one of the game's own items that takes no input. */
  private getNamed(name: string): string {
    const value = findMappedValue(name, this.scope.map);
    if (value !== null) return value;
    const item = findReference(this.scope, name) === null ? this.scope.items.get(name) : undefined;
    if (item === undefined) return this.getPath(name);
    if (itemKinds.isConstant(item.kind)) return this.scope.map.naming.constant(name);
    return this.getCall({ phrase: name, inputs: [], rules: [] });
  }

  /** `first of`, `last of` and `length of` a list and a field of a value; null for any other call. */
  private findMember(phrase: string, inputs: readonly HywayExpression[]): string | null {
    const [owner, ...others] = inputs;
    if (owner === undefined || others.length > 0) return null;
    const value = this.getReceiver(owner);
    const isOptional = typeNames.isOptional(getTypeOf(this.scope, owner));
    const optionalPart = isOptional ? OPTIONAL_PARTS[phrase] : undefined;
    if (optionalPart !== undefined) return `${value}?.${optionalPart} ?? null`;
    if (phrase === "first") return `getRequiredItem(${value}, 0)`;
    if (phrase === "last") {
      // A list that is made here is made once.
      const isMade = !isPath(this.scope, owner);
      return `getRequiredItem(${isMade ? `${value}.slice(-1), 0` : `${value}, ${value}.length - 1`})`;
    }
    if (phrase === LENGTH) return `${value}.length`;
    const fieldType = findFieldType(this.scope, getTypeOf(this.scope, owner), phrase);
    return fieldType === null ? null : `${value}.${toCamelCase(phrase)}`;
  }

  private getCall({ phrase, inputs, rules }: Omit<Of<"call">, "kind">): string {
    const member = this.findMember(phrase, inputs);
    if (member !== null) return member;
    const item = this.scope.items.get(phrase);
    const values = this.getInputs(phrase, inputs, rules);
    if (item !== undefined && isWrittenItem(item)) {
      const taken = isStateless(this.scope, item) ? values : [this.stateName, ...values];
      return `${this.getItemName(item)}(${taken.join(", ")})`;
    }
    const wrapped = getFound(item?.wraps.typescript, `the typescript export of "${phrase}"`);
    if (wrapped.calledAs === null) return `${wrapped.name}(${values.join(", ")})`;
    const names = (item?.inputs ?? []).map((input) => input.name);
    return getFilledCall(
      wrapped.calledAs,
      new Map(names.map((name, at) => [name, values[at] ?? ""])),
    );
  }
}
