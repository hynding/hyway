import { toCamelCase } from "../../patterns/naming-conventions/toCamelCase.js";
import { toPascalCase } from "../../patterns/naming-conventions/toPascalCase.js";
import type { HywayExpression } from "../HywayExpression.js";
import type { HywaySentence } from "../HywaySentence.js";
import { findChoiceWord } from "./findChoiceWord.js";
import { findReference } from "./findReference.js";
import { getFound } from "./getFound.js";
import { getSteps } from "./getSteps.js";
import { getTypeOf } from "./getTypeOf.js";
import type { HywayScope } from "./HywayScope.js";
import type { HywayStep } from "./HywayStep.js";

/** Prettier's print width in this repository. */
const MAX_LINE_LENGTH = 100;
const OWNER_PATHS = { input: "", state: "state.", options: "state.options." };
type GuardWord = NonNullable<HywaySentence["guard"]>["word"];

const VALUES: Readonly<Record<string, string>> = { yes: "true", no: "false", nothing: "null" };
/** The built-in types, as `languages/hyway/maps/typescript.yaml` spells them; the map is not read yet. */
const TYPES: Readonly<Record<string, string>> = {
  number: "number",
  integer: "number",
  count: "number",
  "yes or no": "boolean",
  text: "string",
};

/**
 * Writes a transition as a TypeScript function from one state to the next. TypeScript's
 * transitions give the state alone: a `give` under a guard leaves the state as it was, the
 * end returns it with every `add` and `set` applied, and a caller reads a yes or no as
 * whether the state changed.
 */
export class TypeScriptWriter {
  private readonly scope: HywayScope;

  constructor(scope: HywayScope) {
    this.scope = scope;
  }

  writeItem(): string {
    const { item, state } = this.scope;
    const stateType = this.getTypeName(state.phrase);
    const inputs = item.inputs.map(
      (input) => `${toCamelCase(input.name)}: ${this.getTypeName(input.type)}`,
    );
    const name = this.scope.names[item.phrase] ?? toCamelCase(item.phrase);
    const parameters = [`state: ${stateType}`, ...inputs].join(", ");
    const description = item.description.map((line) => ` * ${line}`);
    return [
      ...(description.length === 0 ? [] : ["/**", ...description, " */"]),
      `${item.isPrivate ? "" : "export "}function ${name}(${parameters}): ${stateType} {`,
      ...this.getBodyLines(getSteps(this.scope)),
      "}",
    ].join("\n");
  }

  private getTypeName(type: string): string {
    return this.scope.names[type] ?? TYPES[type] ?? toPascalCase(type);
  }

  /** Leaves early under each guarded `give`, then returns the state with every change applied. */
  private getBodyLines(steps: readonly HywayStep[]): string[] {
    const lines: string[] = [];
    const changes: string[] = [];
    for (const step of steps) {
      if (step.kind !== "give") {
        changes.push(this.getChange(step));
      } else if (step.guard !== null) {
        lines.push(...this.getLeaveLines(step.guard));
      }
    }
    const next = changes.length === 0 ? "state" : `{ ...state, ${changes.join(", ")} }`;
    return [...lines, `  return ${next};`];
  }

  private getLeaveLines(guard: NonNullable<HywaySentence["guard"]>): string[] {
    const condition = this.getCondition(guard.condition, guard.word);
    const line = `  if (${condition}) return state;`;
    if (line.length <= MAX_LINE_LENGTH) return [line];
    const opening = `  if (${condition}) {`;
    if (opening.length > MAX_LINE_LENGTH) {
      throw new RangeError(`hyway cannot lay out this line yet: "${opening.trim()}"`);
    }
    return [opening, "    return state;", "  }"];
  }

  /** One key of the next state: a list with the value added, a number raised by it, or the value. */
  private getChange(step: Exclude<HywayStep, { kind: "give" }>): string {
    const key = toCamelCase(step.field);
    const value = this.getValue(step.value, step.type);
    if (step.kind === "append") return `${key}: [...${this.getPath(step.field)}, ${value}]`;
    if (step.kind === "increase") return `${key}: ${this.getPath(step.field)} + ${value}`;
    return `${key}: ${value}`;
  }

  private getPath(name: string): string {
    const reference = getFound(findReference(this.scope, name), `the name "${name}"`);
    return `${OWNER_PATHS[reference.owner]}${toCamelCase(name)}`;
  }

  /** A value where a `type` is expected: one of the type's choice words, or any expression. */
  private getValue(expression: HywayExpression, type: string): string {
    const word = findChoiceWord(this.scope, expression, type);
    if (word !== null) return `"${word.name}"`;
    const value = expression.kind === "name" ? VALUES[expression.name] : undefined;
    return value ?? this.getCondition(expression, "when");
  }

  /** The condition as code that is true when it holds (`when`) or when it does not (`unless`). */
  private getCondition(expression: HywayExpression, word: GuardWord): string {
    const isNegated = word === "unless";
    const not = isNegated ? "!" : "";
    switch (expression.kind) {
      case "name":
        return `${not}${this.getPath(expression.name)}`;
      case "is": {
        const left = this.getCondition(expression.left, "when");
        const right = this.getValue(expression.right, getTypeOf(this.scope, expression.left));
        return `${left} ${isNegated ? "!" : "="}== ${right}`;
      }
      case "or":
        // Not (a or b) is written as (not a) and (not b), the way the games do.
        return expression.terms
          .map((term) => this.getCondition(term, word))
          .join(isNegated ? " && " : " || ");
      case "call":
        return `${not}${this.getCall(expression.phrase, expression.inputs)}`;
    }
  }

  private getCall(phrase: string, inputs: readonly HywayExpression[]): string {
    const wrapped = getFound(
      this.scope.items.get(phrase)?.wraps.typescript,
      `the typescript export of "${phrase}"`,
    );
    return `${wrapped.name}(${inputs.map((input) => this.getCondition(input, "when")).join(", ")})`;
  }
}
