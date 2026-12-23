import { toPascalCase } from "../../patterns/naming-conventions/toPascalCase.js";
import type { HywayExpression } from "../HywayExpression.js";
import type { HywaySentence } from "../HywaySentence.js";
import { getCaptures } from "../parsing/getCaptures.js";
import { findChoiceWord } from "./findChoiceWord.js";
import { findReference } from "./findReference.js";
import { getFound } from "./getFound.js";
import { getSteps } from "./getSteps.js";
import { getTypeOf } from "./getTypeOf.js";
import type { HywayScope } from "./HywayScope.js";
import type { HywayStep } from "./HywayStep.js";

/** rustfmt's `max_width` in this repository. */
const MAX_LINE_LENGTH = 100;
/** A transition is a method, so it sits one level inside its `impl`. */
const METHOD_INDENT = "    ";
const BODY_INDENT = "        ";
const INNER_INDENT = "            ";
const OWNER_PATHS = { input: "", state: "self.", options: "self.options." };
const VALUES: Readonly<Record<string, string>> = { yes: "true", no: "false", nothing: "None" };
/** The built-in types, as `languages/hyway/maps/rust.yaml` spells them; the map is not read yet. */
const TYPES: Readonly<Record<string, string>> = {
  number: "f64",
  integer: "i64",
  count: "usize",
  "yes or no": "bool",
  text: "String",
};
/** A call: everything up to its opening parenthesis, then its inputs. */
const CALL = /^([^(]*\()(.*)\)$/;
const DEQUE = "VecDeque";

type GuardWord = NonNullable<HywaySentence["guard"]>["word"];

const toSnakeCase = (phrase: string): string => phrase.replaceAll(" ", "_");

/**
 * Writes a transition as a Rust method that changes `self` and returns what the item
 * provides, laid out as rustfmt would lay it out.
 */
export class RustWriter {
  private readonly scope: HywayScope;

  constructor(scope: HywayScope) {
    this.scope = scope;
  }

  writeItem(): string {
    const { item } = this.scope;
    const inputs = item.inputs.map(
      (input) => `, ${toSnakeCase(input.name)}: ${this.getTypeName(input.type)}`,
    );
    const name = this.scope.names[item.phrase] ?? toSnakeCase(item.phrase);
    const provided = item.provides === null ? "" : ` -> ${this.getTypeName(item.provides)}`;
    const visibility = item.isPrivate ? "" : "pub ";
    return [
      ...item.description.map((line) => `${METHOD_INDENT}/// ${line}`),
      `${METHOD_INDENT}${visibility}fn ${name}(&mut self${inputs.join("")})${provided} {`,
      ...getSteps(this.scope).flatMap((step) => this.getLines(step)),
      `${METHOD_INDENT}}`,
    ].join("\n");
  }

  private getTypeName(type: string): string {
    return this.scope.names[type] ?? TYPES[type] ?? toPascalCase(type);
  }

  private getLines(step: HywayStep): string[] {
    if (step.kind === "give") return this.getGiveLines(step);
    const path = this.getPath(step.field);
    const value = this.getValue(step.value, step.type);
    if (step.kind === "append") {
      return [`${BODY_INDENT}${path}.${this.getPush(step.field)}(${value});`];
    }
    if (step.kind === "increase") return [`${BODY_INDENT}${path} += ${value};`];
    return [`${BODY_INDENT}${path} = ${step.isOptional ? `Some(${value})` : value};`];
  }

  /** How the field's collection takes an item at its end. */
  private getPush(field: string): string {
    const override = this.scope.state.fields.find(({ name }) => name === field)?.keys.rust ?? "";
    return override.startsWith(DEQUE) ? "push_back" : "push";
  }

  private getGiveLines(step: Extract<HywayStep, { kind: "give" }>): string[] {
    const value = this.getValue(step.value, this.scope.item.provides ?? "");
    if (step.guard === null) return [`${BODY_INDENT}${value}`];
    const condition = this.getCondition(step.guard.condition, step.guard.word);
    return [...this.getIfLines(condition), `${INNER_INDENT}return ${value};`, `${BODY_INDENT}}`];
  }

  /** The opening of an `if`, with a call's inputs on lines of their own when one line is too long. */
  private getIfLines(condition: string): string[] {
    const line = `${BODY_INDENT}if ${condition} {`;
    const [opening = "", inputs = ""] = getCaptures(CALL, condition) ?? [];
    if (line.length <= MAX_LINE_LENGTH) return [line];
    if (opening === "") {
      throw new RangeError(`hyway cannot lay out this line yet: "${line.trim()}"`);
    }
    return [
      `${BODY_INDENT}if ${opening}`,
      ...inputs.split(", ").map((input) => `${INNER_INDENT}${input},`),
      `${BODY_INDENT}) {`,
    ];
  }

  private getPath(name: string): string {
    const reference = getFound(findReference(this.scope, name), `the name "${name}"`);
    return `${OWNER_PATHS[reference.owner]}${toSnakeCase(name)}`;
  }

  /** A value where a `type` is expected: a choice word, yes or no, or any expression. */
  private getValue(expression: HywayExpression, type: string): string {
    const word = findChoiceWord(this.scope, expression, type);
    if (word !== null) {
      return `${this.getTypeName(type)}::${word.keys.rust ?? toPascalCase(word.name)}`;
    }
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
        return `${left} ${isNegated ? "!" : "="}= ${right}`;
      }
      case "or":
        return this.getAnyOf(expression.terms, word);
      case "call":
        return `${not}${this.getCall(expression.phrase, expression.inputs)}`;
    }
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

  /** The wrapping's `called as` line with each input put in by name, or a plain call. */
  private getCall(phrase: string, inputs: readonly HywayExpression[]): string {
    const wrapping = this.scope.items.get(phrase);
    const wrapped = getFound(wrapping?.wraps.rust, `the rust export of "${phrase}"`);
    const values = inputs.map((input) => this.getCondition(input, "when"));
    if (wrapped.calledAs === null) return `${wrapped.name}(${values.join(", ")})`;
    return (wrapping?.inputs ?? []).reduce(
      (call, input, index) => call.replaceAll(`_${input.name}_`, values[index] ?? ""),
      wrapped.calledAs,
    );
  }
}
