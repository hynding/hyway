import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import type { HywayExpression } from "../../HywayExpression.js";
import type { HywaySentence } from "../../HywaySentence.js";
import type { HywayStepLine } from "../../HywayStepLine.js";
import { getFound } from "../getFound.js";
import { getTypeOf } from "../getTypeOf.js";
import type { HywayGame } from "../HywayGame.js";
import { isEventful } from "../isEventful.js";
import { TypeScriptExpressions } from "../TypeScriptExpressions.js";
import { typeNames } from "../typeNames.js";
import { getWrittenForm } from "./getWrittenForm.js";
import type { HywayStepPlan } from "./HywayStepPlan.js";
import { typeScriptParsingNames } from "./typeScriptParsingNames.js";

type Line<Kind extends HywayStepLine["kind"]> = Extract<HywayStepLine, { kind: Kind }>;
type Sentence<Kind extends HywaySentence["kind"]> = Extract<HywaySentence, { kind: Kind }>;

const GAME = "this.game";
const WORLD = "this";
/** The name a search gives each item of the list it looks through. */
const EACH = "each";

/** Writes the lines of one step's meaning as TypeScript, reading the game through the world. */
export class TypeScriptStepLines {
  private readonly game: HywayGame;
  private readonly plan: HywayStepPlan;
  private readonly expressions: TypeScriptExpressions;

  constructor(game: HywayGame, plan: HywayStepPlan) {
    this.game = game;
    this.plan = plan;
    this.expressions = new TypeScriptExpressions(plan.scope, GAME, `${GAME}.options`);
  }

  /** The lines as code. Throws a RangeError for a line hyway cannot write yet. */
  getLines(lines: readonly HywayStepLine[]): string[] {
    return lines.flatMap((line) => this.getLine(line));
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
        return this.getPresent(line.name);
      case "fill":
        return [`${WORLD}.options = ${typeScriptParsingNames.options}(table);`];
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
      if (sentence.kind === "do") return [this.getDone(sentence)];
      if (sentence.kind === "set") return [this.getSet(sentence)];
    }
    throw new RangeError(`hyway cannot write the step line "${sentence.text}" yet`);
  }

  private getLet(sentence: Sentence<"let">): string {
    const value = this.expressions.getValue(sentence.value, "");
    this.plan.scope.locals.set(sentence.name, getTypeOf(this.plan.scope, sentence.value));
    return `${WORLD}.${toCamelCase(sentence.name)} = ${value};`;
  }

  /** A transition: the world takes the state it gives, and its events when it reports any. */
  private getDone(sentence: Sentence<"do">): string {
    const { scope } = this.plan;
    const item = getFound(scope.items.get(sentence.phrase), `an item called "${sentence.phrase}"`);
    const isStarting = item.inputs.some(({ name }) =>
      scope.state.fields.some((field) => field.name === name),
    );
    const given = this.expressions.getInputs(sentence.phrase, sentence.inputs);
    // An item that starts a new state takes the state's fields from the world.
    const inputs = sentence.inputs.map((input, index) => {
      const isField =
        input.kind === "name" && scope.state.fields.some((f) => f.name === input.name);
      return isStarting && isField ? `${WORLD}.${toCamelCase(input.name)}` : (given[index] ?? "");
    });
    const call = `${this.expressions.getItemName(item)}(${(isStarting ? inputs : [GAME, ...inputs]).join(", ")})`;
    if (!isEventful(scope.items, sentence.phrase)) return `${WORLD}.state = ${call};`;
    return `({ state: ${WORLD}.state, events: ${WORLD}.events } = ${call});`;
  }

  private getSet(sentence: Sentence<"set">): string {
    const { scope } = this.plan;
    const field = getFound(
      scope.state.fields.find(({ name }) => name === sentence.field),
      `the field "${sentence.field}" of the state`,
    );
    const value = this.expressions.getValue(sentence.value, field.type);
    const name = toCamelCase(field.name);
    return `${WORLD}.state = { ...${GAME}, ${name === value ? name : `${name}: ${value}`} };`;
  }

  private getEach(line: Line<"each">): string[] {
    const { scope } = this.plan;
    const name = toCamelCase(line.name);
    const itemType = typeNames.getItem(getTypeOf(scope, line.list));
    scope.locals.set(line.name, itemType);
    const { list } = line;
    const start =
      list.kind === "range"
        ? `for (let ${name} = ${this.expressions.getValue(list.from, "")}; ${name} < ${this.expressions.getValue(list.to, "")}; ${name} += 1) {`
        : `for (const ${name} of ${this.expressions.getValue(list, "")}) {`;
    return [start, ...this.getLines(line.lines), "}"];
  }

  /** `name is not nothing`: from here on the step reads the name as the value that is there. */
  private getPresent(name: string): string[] {
    const { scope } = this.plan;
    const local = toCamelCase(name);
    const value = this.expressions.getValue({ kind: "name", name }, "");
    const type = getTypeOf(scope, { kind: "name", name });
    scope.locals.set(name, typeNames.getPresent(type));
    return [`const ${local} = ${value};`, `assert.ok(${local} !== null);`];
  }

  /** The placeholder the step compares a value with as a scenario writes it, if `value` is one. */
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
    return typeScriptParsingNames.getWritten(form, this.expressions.getValue(value, ""));
  }

  private getExpected(line: Line<"expect">): string {
    const { condition, isNegated } = line;
    if (!isNegated && condition.kind === "is" && this.isPlaceholder(condition.right)) {
      const expected = this.expressions.getValue(condition.right, "");
      const actual = this.isCompared(condition.right)
        ? this.getWritten(condition.left)
        : this.expressions.getValue(condition.left, "");
      return `assert.equal(${actual}, ${expected});`;
    }
    if (condition.kind === "has" && this.isCompared(condition.item)) {
      const itemType = typeNames.getItem(getTypeOf(this.plan.scope, condition.list));
      const writer = typeScriptParsingNames.getWriterName(getWrittenForm(this.game, itemType));
      const list = this.expressions.getValue(condition.list, "");
      const sought = this.expressions.getValue(condition.item, "");
      return `assert.ok(${isNegated ? "!" : ""}${list}.some((${EACH}) => ${writer}(${EACH}) === ${sought}));`;
    }
    return `assert.ok(${this.expressions.getCondition(condition, isNegated ? "unless" : "when")});`;
  }
}
