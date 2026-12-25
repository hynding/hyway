import type { HywayExpression } from "../../HywayExpression.js";
import type { HywaySentence } from "../../HywaySentence.js";
import type { HywayStepLine } from "../../HywayStepLine.js";
import { getFound } from "../getFound.js";
import { getTypeOf } from "../getTypeOf.js";
import type { HywayGame } from "../HywayGame.js";
import { isEventful } from "../isEventful.js";
import { itemKinds } from "../itemKinds.js";
import { RustExpressions } from "../RustExpressions.js";
import { typeNames } from "../typeNames.js";
import { getWrittenForm } from "./getWrittenForm.js";
import type { HywayPlaceholder } from "./HywayPlaceholder.js";
import type { HywayPlaceholderSource } from "./HywayPlaceholderSource.js";
import type { HywayStepPlan } from "./HywayStepPlan.js";
import { isMentioned } from "./isMentioned.js";
import { rustParsingNames } from "./rustParsingNames.js";

type Line<Kind extends HywayStepLine["kind"]> = Extract<HywayStepLine, { kind: Kind }>;
type Sentence<Kind extends HywaySentence["kind"]> = Extract<HywaySentence, { kind: Kind }>;

const GAME = "game";
const WORLD = "world";
const LANGUAGE = "rust";
/** The type a run of whole numbers counts in. */
const COUNT = "usize";
const TEXT = "String";
const EMPTY = "empty";
/** The name a search gives each item of the list it looks through. */
const EACH = "each";

const toSnakeCase = (phrase: string): string => phrase.replaceAll(" ", "_");

/**
 * Writes the lines of one step's meaning as Rust, reading the game through the variable
 * `game` and the rest of the world through `world`.
 */
export class RustStepLines {
  /** Whether a line written so far changes the game, so that it must be borrowed to change. */
  isChanging = false;
  private readonly game: HywayGame;
  private readonly plan: HywayStepPlan;
  private readonly expressions: RustExpressions;

  constructor(game: HywayGame, plan: HywayStepPlan) {
    this.game = game;
    this.plan = plan;
    this.expressions = new RustExpressions(plan.scope, GAME, `${GAME}.options`);
    const { numbers } = this.expressions;
    for (const placeholder of plan.placeholders) {
      const kept = this.getKept(placeholder.source);
      numbers.locals.set(placeholder.name, kept);
      numbers.localItems.set(placeholder.name, kept);
    }
  }

  /** The type a step's function takes the placeholder as: its number type, or a text. */
  getParameterType(placeholder: HywayPlaceholder): string {
    if (!typeNames.isNumber(placeholder.type)) return TEXT;
    const kept = this.getKept(placeholder.source);
    return kept === "" ? this.expressions.numbers.getKept(placeholder.type, undefined) : kept;
  }

  /** The lines as code. Throws a RangeError for a line hyway cannot write yet. */
  getLines(lines: readonly HywayStepLine[]): string[] {
    return lines.flatMap((line) => this.getLine(line));
  }

  /** The Rust number type the placeholder's source keeps its value, or its items, in. */
  private getKept(source: HywayPlaceholderSource): string {
    const { numbers } = this.expressions;
    const { scope } = this.plan;
    switch (source.kind) {
      case "written":
        return "";
      case "input":
        return numbers.getTaken(source.phrase)[source.index] ?? "";
      case "field":
        return numbers.getMember(
          source.owner === "" ? scope.state : scope.items.get(source.owner),
          source.name,
        );
      case "like":
        return source.isItem
          ? numbers.getItemType(source.expression)
          : numbers.getNatural(source.expression);
      case "count":
        return COUNT;
      case "items":
        return this.getKept(source.of);
    }
  }

  private getLine(line: HywayStepLine): string[] {
    switch (line.kind) {
      case "sentence":
        return this.getSentence(line.sentence);
      case "each":
        return this.getEach(line);
      case "expect":
        return [this.getExpected(line)];
      case "present":
        return [this.getPresent(line.name)];
      case "fill":
        return [`${WORLD}.options = ${rustParsingNames.options}(step);`];
      case "written":
        return [];
      case "native":
      case "unknown":
        throw new RangeError(`hyway cannot write the step line "${line.text}" yet`);
    }
  }

  private getSentence(sentence: HywaySentence): string[] {
    if (sentence.guard === null) {
      if (sentence.kind === "let") return [this.getLet(sentence)];
      if (sentence.kind === "do") return this.getDone(sentence);
      if (sentence.kind === "set") return [this.getSet(sentence)];
    }
    throw new RangeError(`hyway cannot write the step line "${sentence.text}" yet`);
  }

  private getLet(sentence: Sentence<"let">): string {
    const value = this.expressions.getValue(sentence.value, "");
    this.plan.scope.locals.set(sentence.name, getTypeOf(this.plan.scope, sentence.value));
    return `${WORLD}.${toSnakeCase(sentence.name)} = Some(${value});`;
  }

  /** A transition: a method of the game, whose events the world takes when it reports any. */
  private getDone(sentence: Sentence<"do">): string[] {
    const { scope } = this.plan;
    const item = getFound(scope.items.get(sentence.phrase), `an item called "${sentence.phrase}"`);
    const isField = (name: string): boolean => scope.state.fields.some((f) => f.name === name);
    const given = this.expressions.getInputs(sentence.phrase, sentence.inputs, []);
    const name = this.expressions.getItemName(item);
    const hasEvents = isEventful(scope.items, sentence.phrase);
    if (!itemKinds.isCreation(item.kind)) {
      this.isChanging = true;
      const call = `${GAME}.${name}(${given.join(", ")});`;
      return [hasEvents ? `${WORLD}.events = ${call}` : call];
    }
    // There is no state yet to read when one is started: its fields come from the world.
    const inputs = sentence.inputs.map((input, index) =>
      input.kind === "name" && isField(input.name)
        ? `${WORLD}.${toSnakeCase(input.name)}`
        : (given[index] ?? ""),
    );
    const call = `${this.expressions.getTypeName(scope.state.phrase)}::${name}(${inputs.join(", ")})`;
    if (!hasEvents) return [`${WORLD}.state = Some(${call});`];
    return [
      `let (state, reported) = ${call};`,
      `${WORLD}.state = Some(state);`,
      `${WORLD}.events = reported;`,
    ];
  }

  private getSet(sentence: Sentence<"set">): string {
    const { scope } = this.plan;
    const field = getFound(
      scope.state.fields.find(({ name }) => name === sentence.field),
      `the field "${sentence.field}" of the state`,
    );
    const wanted = this.expressions.numbers.getMember(scope.state, field.name);
    const value = this.expressions.getGiven(sentence.value, field.type, wanted);
    // A list kept in a collection of its own is gathered into it.
    const isGathered = typeNames.isList(field.type) && field.keys[LANGUAGE] !== undefined;
    this.isChanging = true;
    return `${GAME}.${toSnakeCase(field.name)} = ${value}${isGathered ? ".into_iter().collect()" : ""};`;
  }

  private getEach(line: Line<"each">): string[] {
    const { scope } = this.plan;
    const { numbers } = this.expressions;
    const { list } = line;
    scope.locals.set(line.name, typeNames.getItem(getTypeOf(scope, list)));
    numbers.locals.set(line.name, numbers.getItemType(list));
    const items =
      list.kind === "range"
        ? `${this.expressions.getValue(list.from, "")}..${this.expressions.getValue(list.to, "")}`
        : this.expressions.getValue(list, "");
    const inner = this.getLines(line.lines);
    const name = toSnakeCase(line.name);
    return [`for ${isMentioned(inner.join("\n"), name) ? name : "_"} in ${items} {`, ...inner, "}"];
  }

  /** `name is not nothing`: from here on the step reads the name as the value that is there. */
  private getPresent(name: string): string {
    const { scope } = this.plan;
    const value = this.expressions.getValue({ kind: "name", name }, "");
    const type = getTypeOf(scope, { kind: "name", name });
    scope.locals.set(name, typeNames.getPresent(type));
    return `let ${toSnakeCase(name)} = ${value}.expect("${name} is nothing");`;
  }

  /** Whether `value` is a placeholder the step compares a value with as a scenario writes it. */
  private isCompared(value: HywayExpression): boolean {
    return (
      value.kind === "name" &&
      this.plan.placeholders.some(({ name, use }) => name === value.name && use === "compared")
    );
  }

  private isPlaceholder(value: HywayExpression): boolean {
    return value.kind === "name" && this.plan.placeholders.some(({ name }) => name === value.name);
  }

  private getWritten(value: HywayExpression): string {
    const form = getWrittenForm(this.game, getTypeOf(this.plan.scope, value));
    return rustParsingNames.getWritten(form, this.expressions.getValue(value, ""));
  }

  private getExpected(line: Line<"expect">): string {
    const { condition, isNegated } = line;
    if (!isNegated && condition.kind === "is" && this.isPlaceholder(condition.right)) {
      const expected = this.expressions.getValue(condition.right, "");
      const actual = this.isCompared(condition.right)
        ? this.getWritten(condition.left)
        : this.expressions.getValue(condition.left, "");
      return `assert_eq!(${actual}, ${expected});`;
    }
    if (condition.kind === "has" && this.isCompared(condition.item)) {
      const itemType = typeNames.getItem(getTypeOf(this.plan.scope, condition.list));
      const writer = rustParsingNames.getWriterName(getWrittenForm(this.game, itemType));
      const list = this.expressions.getValue(condition.list, "");
      const sought = this.expressions.getValue(condition.item, "");
      return `assert!(${isNegated ? "!" : ""}${list}.iter().copied().any(|${EACH}| ${writer}(${EACH}) == ${sought}));`;
    }
    return this.getAsserted(line);
  }

  private getAsserted({ condition, isNegated }: Line<"expect">): string {
    if (isNegated) return `assert!(${this.expressions.getCondition(condition, "unless")});`;
    if (this.isEmptyList(condition)) {
      // Clippy asks for the list itself, so that a failure shows what it held.
      return `assert_eq!(${this.expressions.getValue(condition.left, "")}.as_slice(), []);`;
    }
    return `assert!(${this.expressions.getCondition(condition, "when")});`;
  }

  /** Whether the condition is `list is empty` for a list kept as a `Vec`, which has a slice. */
  private isEmptyList(
    condition: HywayExpression,
  ): condition is Extract<HywayExpression, { kind: "is" }> {
    if (condition.kind !== "is" || condition.right.kind !== "name") return false;
    if (condition.right.name !== EMPTY || condition.left.kind !== "name") return false;
    const { name } = condition.left;
    const field = this.plan.scope.state.fields.find((candidate) => candidate.name === name);
    return this.plan.scope.locals.has(name) || field?.keys[LANGUAGE] === undefined;
  }
}
