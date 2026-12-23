import { toPascalCase } from "../../patterns/naming-conventions/toPascalCase.js";
import type { HywayItem } from "../HywayItem.js";
import type { HywaySentence } from "../HywaySentence.js";
import { getCaptures } from "../parsing/getCaptures.js";
import { findNarrowedName } from "./findNarrowedName.js";
import { getChange } from "./getChange.js";
import { getFound } from "./getFound.js";
import { getTypeOf } from "./getTypeOf.js";
import type { HywayChange } from "./HywayChange.js";
import type { HywayScope } from "./HywayScope.js";
import { isEventful } from "./isEventful.js";
import { isLeavingBlock } from "./isLeavingBlock.js";
import { RustExpressions } from "./RustExpressions.js";
import { typeNames } from "./typeNames.js";

type Guard = NonNullable<HywaySentence["guard"]>;
type Sentence<Kind extends HywaySentence["kind"]> = Extract<HywaySentence, { kind: Kind }>;

/** rustfmt's `max_width` in this repository. */
const MAX_LINE_LENGTH = 100;
const INDENT = "    ";
/** An item is a method, so it sits one level inside its `impl` and its body two. */
const BODY_DEPTH = 2;
const TRANSITION = "#";
const PREDICATE = "?";
const EVENTS = "!";
/** A call: everything up to its opening parenthesis, then its inputs. */
const CALL = /^([^(]*\()(.*)\)$/;
const DEQUE = "VecDeque";
/** The sentences only a transition may hold: they change the state, leave without a value or report. */
const STATE_KINDS: ReadonlySet<string> = new Set(["add", "set", "stop", "do", "emit"]);
/** A statement that leaves the method, and the value it leaves with. */
const RETURN = /^(\s*)return(?: (.+))?;$/;

const toSnakeCase = (phrase: string): string => phrase.replaceAll(" ", "_");

/**
 * Writes an item as a Rust method. A transition changes `self` in the order written and
 * returns what the item provides, or the events it reports when it reports any; a function
 * or predicate borrows `self` and returns its value.
 */
export class RustWriter {
  private readonly scope: HywayScope;
  private readonly isTransition: boolean;
  private readonly isEventful: boolean;
  private readonly expressions: RustExpressions;

  constructor(scope: HywayScope) {
    this.scope = scope;
    this.isTransition = scope.item.kind === TRANSITION;
    this.isEventful = isEventful(scope.items, scope.item.phrase);
    this.expressions = new RustExpressions(scope);
  }

  writeItem(): string {
    const { item } = this.scope;
    const inputs = item.inputs.map(
      (input) => `, ${toSnakeCase(input.name)}: ${this.expressions.getTypeName(input.type)}`,
    );
    const receiver = this.isTransition ? "&mut self" : "&self";
    const providedType = this.getProvidedType();
    const provided = providedType === "" ? "" : ` -> ${providedType}`;
    const signature = `fn ${this.expressions.getItemName(item)}(${receiver}${inputs.join("")})`;
    return [
      ...item.description.map((line) => `${INDENT}/// ${line}`),
      `${INDENT}${item.isPrivate ? "" : "pub "}${signature}${provided} {`,
      ...this.getBodyLines(),
      `${INDENT}}`,
    ].join("\n");
  }

  private getProvidedType(): string {
    const { item } = this.scope;
    if (this.isEventful) return `Vec<${this.expressions.getTypeName(this.getEvents().phrase)}>`;
    if (item.kind === PREDICATE) return this.expressions.getTypeName(typeNames.yesOrNo);
    return item.provides === null ? "" : this.expressions.getTypeName(item.provides);
  }

  private getEvents(): HywayItem {
    const events = [...this.scope.items.values()].find((item) => item.kind === EVENTS);
    return getFound(events, "the events the game reports");
  }

  /** The body, ending in the value it returns where the last statement would return it. */
  private getBodyLines(): string[] {
    const indent = INDENT.repeat(BODY_DEPTH);
    const { sentences } = this.scope.item;
    const lines = this.getBlockLines(sentences, BODY_DEPTH);
    if (!this.isEventful) return this.getEndedLines(lines);
    const ending = isLeavingBlock(sentences) ? [] : [`${indent}return events;`];
    return this.getEndedLines([`${indent}let mut events = Vec::new();`, ...lines, ...ending]);
  }

  /** The lines with a last `return value;` as the bare value, and a last bare `return;` dropped. */
  private getEndedLines(lines: readonly string[]): string[] {
    const [indent = "", value = ""] = getCaptures(RETURN, lines.at(-1) ?? "") ?? [];
    if (indent !== INDENT.repeat(BODY_DEPTH)) return [...lines];
    return [...lines.slice(0, -1), ...(value === "" ? [] : [`${indent}${value}`])];
  }

  private getBlockLines(sentences: readonly HywaySentence[], depth: number): string[] {
    return sentences.flatMap((sentence) => {
      const narrowed = findNarrowedName(this.scope, sentence);
      const lines = this.getSentenceLines(sentence, depth);
      if (narrowed !== null) {
        const type = this.scope.locals.get(narrowed) ?? "";
        this.scope.locals.set(narrowed, typeNames.getPresent(type));
      }
      return lines;
    });
  }

  private getSentenceLines(sentence: HywaySentence, depth: number): string[] {
    const indent = INDENT.repeat(depth);
    if (sentence.kind === "when") return this.getWhenLines(sentence, depth);
    if (!this.isTransition && STATE_KINDS.has(sentence.kind)) {
      throw new RangeError(`hyway cannot write "${sentence.text}" in "${this.scope.item.phrase}"`);
    }
    const statements = this.getStatements(sentence);
    if (sentence.guard === null) return statements.map((statement) => `${indent}${statement}`);
    return [
      ...this.getIfLines(sentence.guard, depth),
      ...statements.map((statement) => `${indent}${INDENT}${statement}`),
      `${indent}}`,
    ];
  }

  /** The opening of an `if`, with a call's inputs on lines of their own when one line is too long. */
  private getIfLines(guard: Guard, depth: number): string[] {
    const indent = INDENT.repeat(depth);
    const condition = this.expressions.getCondition(guard.condition, guard.word);
    const line = `${indent}if ${condition} {`;
    const [opening = "", inputs = ""] = getCaptures(CALL, condition) ?? [];
    if (line.length <= MAX_LINE_LENGTH) return [line];
    if (opening === "") {
      throw new RangeError(`hyway cannot lay out this line yet: "${line.trim()}"`);
    }
    return [
      `${indent}if ${opening}`,
      ...inputs.split(", ").map((input) => `${indent}${INDENT}${input},`),
      `${indent}) {`,
    ];
  }

  /**
   * A `when` block as an `if` chain. A block that leaves when a name is nothing is a
   * `let ... else`, which leaves the name holding what is there.
   */
  private getWhenLines(sentence: Sentence<"when">, depth: number): string[] {
    const indent = INDENT.repeat(depth);
    const narrowed = findNarrowedName(this.scope, sentence);
    const [only] = sentence.branches;
    if (narrowed !== null && only !== undefined) {
      const name = this.expressions.getPath(narrowed);
      const inner = this.getBlockLines(only.sentences, depth + 1);
      return [`${indent}let Some(${name}) = ${name} else {`, ...inner, `${indent}};`];
    }
    const lines = sentence.branches.flatMap((branch, index) => {
      const condition =
        branch.condition === null
          ? ""
          : `if ${this.expressions.getCondition(branch.condition, "when")} `;
      const head = `${index === 0 ? "" : "} else "}${condition}{`;
      return [`${indent}${head}`, ...this.getBlockLines(branch.sentences, depth + 1)];
    });
    return [...lines, `${indent}}`];
  }

  /** One sentence as statements, without its guard. */
  private getStatements(sentence: Exclude<HywaySentence, { kind: "when" }>): string[] {
    switch (sentence.kind) {
      case "give":
        return [`return ${this.expressions.getGiven(sentence.value, this.getGivenType())};`];
      case "stop":
        return [this.isEventful ? "return events;" : "return;"];
      case "let":
        return [this.getDeclaration(sentence)];
      case "do":
        return [this.getDoStatement(sentence)];
      case "emit":
        return [this.getEmitStatement(sentence)];
      case "unknown":
        throw new RangeError(`hyway cannot read this sentence yet: "${sentence.text}"`);
      case "add":
      case "set":
        return [this.getChangeStatement(getChange(this.scope, sentence))];
    }
  }

  /** The type a `give` hands back; a transition that reports events gives nothing else. */
  private getGivenType(): string {
    const { item } = this.scope;
    if (this.isEventful) {
      throw new RangeError(`hyway cannot write "${item.phrase}" yet: it gives and reports events`);
    }
    return item.kind === PREDICATE ? typeNames.yesOrNo : (item.provides ?? "");
  }

  private getChangeStatement(change: HywayChange): string {
    const path = this.expressions.getPath(change.field);
    const { value } = change;
    if (
      value.kind === "without" &&
      value.list.kind === "name" &&
      value.list.name === change.field
    ) {
      return `${path}.${this.getEndMethod(change.field, "pop", value.end)}();`;
    }
    if (change.kind === "append") {
      const item = this.expressions.getValue(value, change.type);
      return `${path}.${this.getEndMethod(change.field, "push", "last")}(${item});`;
    }
    if (change.kind === "increase") {
      return `${path} += ${this.expressions.getValue(value, change.type)};`;
    }
    const given = this.expressions.getGiven(value, change.type);
    return `${path} = ${change.isOptional ? `Some(${given})` : given};`;
  }

  /** How the field's collection adds or drops an item at one of its ends. */
  private getEndMethod(field: string, verb: "push" | "pop", end: "first" | "last"): string {
    const override = this.scope.state.fields.find(({ name }) => name === field)?.keys.rust ?? "";
    if (override.startsWith(DEQUE)) return `${verb}_${end === "first" ? "front" : "back"}`;
    if (end === "last") return verb;
    throw new RangeError(`hyway cannot ${verb} the first of "${field}" yet: it is not a deque`);
  }

  private getDeclaration(sentence: Sentence<"let">): string {
    const type = getTypeOf(this.scope, sentence.value);
    const value = this.expressions.getGiven(sentence.value, type);
    this.scope.locals.set(sentence.name, type);
    return `let ${this.expressions.getPath(sentence.name)} = ${value};`;
  }

  /** Another transition done to the state; one that reports events hands them on. */
  private getDoStatement(sentence: Sentence<"do">): string {
    const { phrase, inputs } = sentence;
    const item = getFound(this.scope.items.get(phrase), `an item called "${phrase}"`);
    const values = this.expressions.getInputs(phrase, inputs).join(", ");
    const call = `self.${this.expressions.getItemName(item)}(${values})`;
    return isEventful(this.scope.items, phrase) ? `events.extend(${call});` : `${call};`;
  }

  private getEmitStatement(sentence: Sentence<"emit">): string {
    const events = this.getEvents();
    const types = events.fields.find((field) => field.name === sentence.event)?.keys ?? {};
    const pairs = sentence.pairs.map((pair) => {
      const key = toSnakeCase(pair.name);
      const value = this.expressions.getValue(pair.value, types[pair.name] ?? "");
      return key === value ? key : `${key}: ${value}`;
    });
    const name = `${this.expressions.getTypeName(events.phrase)}::${toPascalCase(sentence.event)}`;
    return `events.push(${pairs.length === 0 ? name : `${name} { ${pairs.join(", ")} }`});`;
  }
}
