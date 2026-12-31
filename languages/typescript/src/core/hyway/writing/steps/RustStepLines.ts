import type { HywaySentence } from "../../HywaySentence.js";
import type { HywayStepLine } from "../../HywayStepLine.js";
import { getFound } from "../getFound.js";
import { getRustDeclaration } from "../getRustDeclaration.js";
import { getTypeOf } from "../getTypeOf.js";
import type { HywayGame } from "../HywayGame.js";
import { isEventful } from "../isEventful.js";
import { itemKinds } from "../itemKinds.js";
import { RustChanges } from "../RustChanges.js";
import { RustExpressions } from "../RustExpressions.js";
import { typeNames } from "../typeNames.js";
import { getTableCell } from "./getTableCell.js";
import { getKeptNames } from "./getKeptNames.js";
import type { HywayPlaceholder } from "./HywayPlaceholder.js";
import type { HywayPlaceholderSource } from "./HywayPlaceholderSource.js";
import type { HywayStepPlan } from "./HywayStepPlan.js";
import { isHeldInWorld } from "./isHeldInWorld.js";
import { isMentioned } from "./isMentioned.js";
import { isTableLine } from "./isTableLine.js";
import { rustParsingNames } from "./rustParsingNames.js";
import { RustStepExpectations } from "./RustStepExpectations.js";

type Line<Kind extends HywayStepLine["kind"]> = Extract<HywayStepLine, { kind: Kind }>;
type Sentence<Kind extends HywaySentence["kind"]> = Extract<HywaySentence, { kind: Kind }>;

const GAME = "game";
const WORLD = "world";
const LANGUAGE = "rust";
/** The type a run of whole numbers counts in. */
const COUNT = "usize";
const TEXT = "String";

const toSnakeCase = (phrase: string): string => phrase.replaceAll(" ", "_");

/**
 * Writes the lines of one step's meaning as Rust, reading the game through the variable
 * `game` and the rest of the world through `world`.
 */
export class RustStepLines {
  /** Whether a line written so far changes the game, so that it must be borrowed to change. */
  isChanging = false;
  private readonly plan: HywayStepPlan;
  private readonly expressions: RustExpressions;
  private readonly expectations: RustStepExpectations;
  /** The names the steps keep in the world. */
  private readonly kept: ReadonlySet<string>;

  constructor(game: HywayGame, plan: HywayStepPlan) {
    this.plan = plan;
    this.expressions = new RustExpressions(plan.scope, GAME, `${GAME}.options`);
    this.expectations = new RustStepExpectations(game, plan, this.expressions);
    const { numbers, ownership } = this.expressions;
    this.kept = new Set(getKeptNames(game).map(({ name }) => name));
    for (const name of this.kept) ownership.lent.add(name);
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
        return this.getKeptLike(source);
      case "count":
        return COUNT;
      case "items":
        return this.getKept(source.of);
      case "inner": {
        const { lists } = this.expressions;
        const inner = { name: source.name, list: source.list, isLent: true };
        return lists.withItem(inner, () => this.getKept(source.of))[1];
      }
    }
  }

  /** The number type of the value a placeholder is held against, or of its items. */
  private getKeptLike(source: Extract<HywayPlaceholderSource, { kind: "like" }>): string {
    const { numbers } = this.expressions;
    return source.isItem
      ? numbers.getItemType(source.expression)
      : numbers.getNatural(source.expression);
  }

  private getLine(line: HywayStepLine): string[] {
    if (isTableLine(line)) return [this.getTableRead(line)];
    switch (line.kind) {
      case "sentence":
        return this.getSentence(line.sentence);
      case "each":
        return this.getEach(line);
      case "expect":
        return [this.expectations.getExpected(line)];
      case "present":
        return [this.getPresent(line.name)];
      case "refused":
        return [this.getRefused(line)];
      case "written":
        return [];
      case "native":
      case "unknown":
        throw new RangeError(`hyway cannot write the step line "${line.text}" yet`);
    }
  }

  private getTableRead(line: Line<"fill" | "table">): string {
    if (line.kind === "fill") return `${WORLD}.options = ${rustParsingNames.options}(step);`;
    this.plan.scope.locals.set(line.name, line.type);
    const reader = rustParsingNames.getTableReaderName(getTableCell(this.plan.scope, line.type));
    return `let ${toSnakeCase(line.name)} = ${reader}(step);`;
  }

  private getSentence(sentence: HywaySentence): string[] {
    if (sentence.guard === null) {
      if (sentence.kind === "let") return [this.getLet(sentence)];
      if (sentence.kind === "do") return this.getDone(sentence);
      if (sentence.kind === "set") return [this.getSet(sentence)];
      if (sentence.kind === "add") {
        this.isChanging = true;
        return new RustChanges(this.expressions).getStatements(sentence);
      }
    }
    throw new RangeError(`hyway cannot write the step line "${sentence.text}" yet`);
  }

  /** A name given a value: kept in the world when another step reads it, else the step's own. */
  private getLet(sentence: Sentence<"let">): string {
    if (!this.kept.has(sentence.name)) return getRustDeclaration(this.expressions, sentence);
    const value = this.expressions.getGiven(sentence.value, "", "");
    this.plan.scope.locals.set(sentence.name, getTypeOf(this.plan.scope, sentence.value));
    return `${WORLD}.${toSnakeCase(sentence.name)} = Some(${value});`;
  }

  /** A transition: a method of the game, whose events the world takes when it reports any. */
  private getDone(sentence: Sentence<"do">): string[] {
    const { scope } = this.plan;
    const { phrase, inputs } = sentence;
    const item = getFound(scope.items.get(phrase), `an item called "${phrase}"`);
    const hasEvents = isEventful(scope.items, phrase);
    if (!itemKinds.isCreation(item.kind)) {
      this.isChanging = true;
      const given = this.expressions.getInputs(phrase, inputs, []);
      const call = `${GAME}.${this.expressions.getItemName(item)}(${given.join(", ")});`;
      return [hasEvents ? `${WORLD}.events = ${call}` : call];
    }
    const call = this.getCreated(sentence);
    if (!hasEvents) return [`${WORLD}.state = Some(${call});`];
    return [
      `let (state, reported) = ${call};`,
      `${WORLD}.state = Some(state);`,
      `${WORLD}.events = reported;`,
    ];
  }

  /** A new state. There is none yet to read: its fields come from the world. */
  private getCreated({ phrase, inputs }: Sentence<"do">): string {
    const { scope } = this.plan;
    const item = getFound(scope.items.get(phrase), `an item called "${phrase}"`);
    const given = this.expressions.getInputs(phrase, inputs, []);
    const { ownership } = this.expressions;
    const taken = inputs.map((input, index) => {
      const expected = item.inputs[index];
      if (!isHeldInWorld(scope, input) || expected === undefined) return given[index] ?? "";
      const held = `${WORLD}.${toSnakeCase(input.name)}`;
      if (ownership.isCopied(expected.type)) return held;
      return ownership.isLent(item, expected) ? `&${held}` : `${held}.clone()`;
    });
    const type = this.expressions.getTypeName(scope.state.phrase);
    return `${type}::${this.expressions.getItemName(item)}(${taken.join(", ")})`;
  }

  private getRefused({ sentence, message }: Line<"refused">): string {
    const call = this.getCreated(sentence);
    return `assert_eq!(${rustParsingNames.refusal}(|| ${call}), ${toSnakeCase(message)});`;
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
    const { lists, numbers, ownership } = this.expressions;
    const { list } = line;
    const itemType = typeNames.getItem(getTypeOf(scope, list));
    scope.locals.set(line.name, itemType);
    numbers.locals.set(line.name, numbers.getItemType(list));
    // A list of the state stays there, so its items are lent.
    const isLent = ownership.isCloned(list) && !ownership.isBorrowed(list);
    if (isLent && !lists.isCopied(list)) ownership.lent.add(line.name);
    const items =
      list.kind === "range"
        ? `${this.expressions.getValue(list.from, "")}..${this.expressions.getValue(list.to, "")}`
        : `${isLent ? "&" : ""}${this.expressions.getValue(list, "")}`;
    const inner = this.getLines(line.lines);
    const name = toSnakeCase(line.name);
    const item = `${isLent && lists.isCopied(list) ? "&" : ""}${name}`;
    return [`for ${isMentioned(inner.join("\n"), name) ? item : "_"} in ${items} {`, ...inner, "}"];
  }

  /** `name is not nothing`: from here on the step reads the name as the value that is there. */
  private getPresent(name: string): string {
    const { scope } = this.plan;
    const value = this.expressions.getValue({ kind: "name", name }, "");
    const type = getTypeOf(scope, { kind: "name", name });
    scope.locals.set(name, typeNames.getPresent(type));
    return `let ${toSnakeCase(name)} = ${value}.expect("${name} is nothing");`;
  }
}
