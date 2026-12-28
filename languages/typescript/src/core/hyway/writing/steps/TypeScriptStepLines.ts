import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import type { HywaySentence } from "../../HywaySentence.js";
import type { HywayStepLine } from "../../HywayStepLine.js";
import { getFound } from "../getFound.js";
import { getTypeOf } from "../getTypeOf.js";
import { getTypeScriptChange } from "../getTypeScriptChange.js";
import type { HywayGame } from "../HywayGame.js";
import { isEventful } from "../isEventful.js";
import { itemKinds } from "../itemKinds.js";
import { TypeScriptExpressions } from "../TypeScriptExpressions.js";
import { typeNames } from "../typeNames.js";
import { getTableCell } from "./getTableCell.js";
import { getKeptNames } from "./getKeptNames.js";
import type { HywayStepPlan } from "./HywayStepPlan.js";
import { isHeldInWorld } from "./isHeldInWorld.js";
import { isTableLine } from "./isTableLine.js";
import { typeScriptParsingNames } from "./typeScriptParsingNames.js";
import { TypeScriptStepExpectations } from "./TypeScriptStepExpectations.js";

type Line<Kind extends HywayStepLine["kind"]> = Extract<HywayStepLine, { kind: Kind }>;
type Sentence<Kind extends HywaySentence["kind"]> = Extract<HywaySentence, { kind: Kind }>;

const GAME = "this.game";
const WORLD = "this";

/** Writes the lines of one step's meaning as TypeScript, reading the game through the world. */
export class TypeScriptStepLines {
  private readonly plan: HywayStepPlan;
  private readonly expressions: TypeScriptExpressions;
  private readonly expectations: TypeScriptStepExpectations;
  /** The names the steps keep in the world. */
  private readonly kept: ReadonlySet<string>;

  constructor(game: HywayGame, plan: HywayStepPlan) {
    this.plan = plan;
    this.kept = new Set(getKeptNames(game).map(({ name }) => name));
    this.expressions = new TypeScriptExpressions(plan.scope, GAME, `${GAME}.options`);
    this.expectations = new TypeScriptStepExpectations(game, plan, this.expressions);
  }

  /** The lines as code. Throws a RangeError for a line hyway cannot write yet. */
  getLines(lines: readonly HywayStepLine[]): string[] {
    return lines.flatMap((line) => this.getLine(line));
  }

  private getLine(line: HywayStepLine): string[] {
    if (isTableLine(line)) return [this.getTableRead(line)];
    switch (line.kind) {
      case "sentence":
        return this.getSentence(line.sentence);
      case "each":
        return this.getEach(line);
      case "expect":
        return this.expectations.getExpected(line);
      case "present":
        return this.getPresent(line.name);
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
    if (line.kind === "fill") return `${WORLD}.options = ${typeScriptParsingNames.options}(table);`;
    this.plan.scope.locals.set(line.name, line.type);
    const cell = getTableCell(this.plan.scope, line.type);
    const reader = typeScriptParsingNames.getTableReaderName(cell);
    return `const ${toCamelCase(line.name)} = ${reader}(table);`;
  }

  private getSentence(sentence: HywaySentence): string[] {
    if (sentence.guard === null) {
      if (sentence.kind === "let") return [this.getLet(sentence)];
      if (sentence.kind === "do") return [this.getDone(sentence)];
      if (sentence.kind === "set") return [this.getSet(sentence)];
      if (sentence.kind === "add") return [this.getAdded(sentence)];
    }
    throw new RangeError(`hyway cannot write the step line "${sentence.text}" yet`);
  }

  /** A name given a value: kept in the world when another step reads it, else the step's own. */
  private getLet(sentence: Sentence<"let">): string {
    if (!this.kept.has(sentence.name)) {
      return this.expressions.getDeclaration(sentence.name, sentence.value);
    }
    const value = this.expressions.getValue(sentence.value, "");
    this.plan.scope.locals.set(sentence.name, getTypeOf(this.plan.scope, sentence.value));
    return `${WORLD}.${toCamelCase(sentence.name)} = ${value};`;
  }

  /** A transition: the world takes the state it gives, and its events when it reports any. */
  private getDone(sentence: Sentence<"do">): string {
    const call = this.getStateCall(sentence);
    if (!isEventful(this.plan.scope.items, sentence.phrase)) return `${WORLD}.state = ${call};`;
    return `({ state: ${WORLD}.state, events: ${WORLD}.events } = ${call});`;
  }

  /** A call of a transition or a creation. A creation has no state yet to read: its fields come from the world. */
  private getStateCall({ phrase, inputs }: Sentence<"do">): string {
    const { scope } = this.plan;
    const item = getFound(scope.items.get(phrase), `an item called "${phrase}"`);
    const isStarting = itemKinds.isCreation(item.kind);
    const given = this.expressions.getInputs(phrase, inputs, []);
    const taken = inputs.map((input, index) =>
      isStarting && isHeldInWorld(scope, input)
        ? `${WORLD}.${toCamelCase(input.name)}`
        : (given[index] ?? ""),
    );
    const name = this.expressions.getItemName(item);
    return `${name}(${(isStarting ? taken : [GAME, ...taken]).join(", ")})`;
  }

  private getRefused({ sentence, message }: Line<"refused">): string {
    const text = toCamelCase(message);
    const expected = `{ name: "RangeError", ${text === "message" ? text : `message: ${text}`} }`;
    return `assert.throws(() => ${this.getStateCall(sentence)}, ${expected});`;
  }

  private getAdded(sentence: Sentence<"add">): string {
    const writing = { scope: this.plan.scope, expressions: this.expressions, stateName: GAME };
    return `${WORLD}.state = { ...${GAME}, ${getTypeScriptChange(writing, sentence)} };`;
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
    const isNamed = value === local;
    return [...(isNamed ? [] : [`const ${local} = ${value};`]), `assert.ok(${local} !== null);`];
  }
}
