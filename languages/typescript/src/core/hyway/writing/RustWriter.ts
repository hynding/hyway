import { toPascalCase } from "../../patterns/naming-conventions/toPascalCase.js";
import type { HywayItem } from "../HywayItem.js";
import type { HywaySentence } from "../HywaySentence.js";
import { getCaptures } from "../parsing/getCaptures.js";
import { findCreation } from "./findCreation.js";
import { findNarrowedName } from "./findNarrowedName.js";
import { getAllSentences } from "./getAllSentences.js";
import { getChange } from "./getChange.js";
import { getDoneItem } from "./getDoneItem.js";
import { getFound } from "./getFound.js";
import { getRustPanicsSection } from "./getRustPanicsSection.js";
import { getTypeOf } from "./getTypeOf.js";
import type { HywayChange } from "./HywayChange.js";
import type { HywayCreation } from "./HywayCreation.js";
import type { HywayScope } from "./HywayScope.js";
import { isEventful } from "./isEventful.js";
import { isLeavingBlock } from "./isLeavingBlock.js";
import { itemKinds } from "./itemKinds.js";
import { RustExpressions } from "./RustExpressions.js";
import { typeNames } from "./typeNames.js";

type Guard = NonNullable<HywaySentence["guard"]>;
type Sentence<Kind extends HywaySentence["kind"]> = Extract<HywaySentence, { kind: Kind }>;

/** rustfmt's `max_width` in this repository. */
const MAX_LINE_LENGTH = 100;
const INDENT = "    ";
/** An item is a method, so it sits one level inside its `impl` and its body two. */
const BODY_DEPTH = 2;
const EVENTS = "!";
/** A call: everything up to its opening parenthesis, then its inputs. */
const CALL = /^([^( ]*\()([^()]*)\)$/;
const DEQUE = "VecDeque";
const SELF = "self";
/** The variable a new state is kept in while the function that starts it goes on. */
const NEW_STATE = "state";
const OPTIONS = "options";
/** The sentences that change a state that already exists. */
const CHANGING_KINDS: ReadonlySet<string> = new Set(["add", "set", "do"]);
/** The sentences only a transition may hold: they change the state, leave without a value or report. */
const STATE_KINDS: ReadonlySet<string> = new Set(["add", "set", "stop", "do", "emit"]);
/** The values that are lists made item by item. */
const COLLECTED_KINDS: ReadonlySet<string> = new Set(["each", "those", "without", "followed"]);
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
  /** How the item starts a new state, when it does: it is then a function, not a method. */
  private readonly creation: HywayCreation | null;
  private readonly expressions: RustExpressions;

  constructor(scope: HywayScope) {
    this.scope = scope;
    this.isTransition = itemKinds.isStateful(scope.item.kind);
    this.isEventful = isEventful(scope.items, scope.item.phrase);
    this.creation = findCreation(scope);
    this.expressions =
      this.creation === null
        ? new RustExpressions(scope, SELF, `${SELF}.${OPTIONS}`)
        : new RustExpressions(scope, NEW_STATE, OPTIONS);
  }

  writeItem(): string {
    const { item } = this.scope;
    const lines = item.native.rust ?? this.getItemLines();
    // Code written by hand says for itself when it panics.
    const panics =
      item.native.rust === undefined ? getRustPanicsSection(lines, item.description) : [];
    return [...item.description.map((line) => `/// ${line}`), ...panics, ...lines]
      .map((line) => (line === "" ? line : `${INDENT}${line}`))
      .join("\n");
  }

  /** The method from its signature to its closing brace, as it stands inside its `impl`. */
  private getItemLines(): string[] {
    const { item } = this.scope;
    const inputs = item.inputs.map(
      (input) => `${toSnakeCase(input.name)}: ${this.expressions.getTypeName(input.type)}`,
    );
    const receiver = this.isTransition ? "&mut self" : "&self";
    const parameters = this.creation === null ? [receiver, ...inputs] : inputs;
    const providedType = this.getProvidedType();
    const provided = providedType === "" ? "" : ` -> ${providedType}`;
    const signature = `fn ${this.expressions.getItemName(item)}(${parameters.join(", ")})`;
    // A public method that only hands back a value is of no use to a caller who drops it.
    const isValueOnly = !this.isTransition && !item.isPrivate;
    return [
      ...(isValueOnly ? ["#[must_use]"] : []),
      `${item.isPrivate ? "" : "pub "}${signature}${provided} {`,
      ...this.getBodyLines().map((line) => line.slice(INDENT.length)),
      "}",
    ];
  }

  private getProvidedType(): string {
    const { item } = this.scope;
    const events = this.isEventful
      ? `Vec<${this.expressions.getTypeName(this.getEvents().phrase)}>`
      : "";
    if (this.creation !== null) return this.isEventful ? `(Self, ${events})` : "Self";
    if (this.isEventful) return events;
    if (itemKinds.isPredicate(item.kind)) return this.expressions.getTypeName(typeNames.yesOrNo);
    if (item.provides === null) return "";
    return item.providedAs.rust ?? this.expressions.getTypeName(item.provides);
  }

  private getEvents(): HywayItem {
    const events = [...this.scope.items.values()].find((item) => item.kind === EVENTS);
    return getFound(events, "the events the game reports");
  }

  /** What the item hands back where it ends or stops; "" when that is nothing. */
  private getResult(): string {
    const events = this.isEventful ? "events" : "";
    if (this.creation === null) return events;
    return this.isEventful ? `(${NEW_STATE}, ${events})` : NEW_STATE;
  }

  /** The body, ending in the value it returns where the last statement would return it. */
  private getBodyLines(): string[] {
    const indent = INDENT.repeat(BODY_DEPTH);
    const { sentences } = this.scope.item;
    const result = this.getResult();
    const lines =
      this.creation === null
        ? this.getBlockLines(sentences, BODY_DEPTH)
        : this.getCreationLines(this.creation);
    const isEnded = result === "" || isLeavingBlock(sentences);
    return this.getEndedLines([
      ...(this.isEventful ? [`${indent}let mut events = Vec::new();`] : []),
      ...lines,
      ...(isEnded ? [] : [`${indent}return ${result};`]),
    ]);
  }

  /** A new state: the names worked out first, the state with every field, then the rest. */
  private getCreationLines(creation: HywayCreation): string[] {
    const indent = INDENT.repeat(BODY_DEPTH);
    const lets = this.getBlockLines(creation.lets, BODY_DEPTH);
    const fields = this.scope.state.fields.map((field) => {
      const sentence = creation.sets.get(field.name);
      const key = toSnakeCase(field.name);
      return sentence === undefined ? key : `${key}: ${this.getFirstValue(sentence)}`;
    });
    const isChanging = getAllSentences(creation.rest).some(({ kind }) => CHANGING_KINDS.has(kind));
    const keyword = isChanging ? "let mut" : "let";
    return [
      ...lets,
      `${indent}${keyword} ${NEW_STATE} = Self { ${fields.join(", ")} };`,
      ...this.getBlockLines(creation.rest, BODY_DEPTH),
    ];
  }

  /** The value a new state's field starts with; an empty list is its collection's own. */
  private getFirstValue(sentence: Sentence<"set">): string {
    const change = getChange(this.scope, sentence);
    if (change.value.kind === "none" && this.isDeque(change.field)) return `${DEQUE}::new()`;
    const given = this.expressions.getGiven(change.value, change.type, this.getKept(change));
    return change.isOptional ? `Some(${given})` : given;
  }

  /** The Rust number type the state keeps the changed field in. */
  private getKept(change: HywayChange): string {
    return this.expressions.numbers.getMember(this.scope.state, change.field);
  }

  private isDeque(field: string): boolean {
    const override = this.scope.state.fields.find(({ name }) => name === field)?.keys.rust ?? "";
    return override.startsWith(DEQUE);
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
    const narrowed = findNarrowedName(this.scope, sentence);
    const name = narrowed === null ? "" : this.expressions.getPath(narrowed);
    return [
      ...(narrowed === null
        ? this.getIfLines(sentence.guard, depth)
        : [`${indent}let Some(${name}) = ${name} else {`]),
      ...statements.map((statement) => `${indent}${INDENT}${statement}`),
      `${indent}}${narrowed === null ? "" : ";"}`,
    ];
  }

  /** The opening of an `if`, with a call's inputs on lines of their own when one line is too long. */
  private getIfLines(guard: Guard, depth: number): string[] {
    const indent = INDENT.repeat(depth);
    const condition = this.expressions.getCondition(guard.condition, guard.word);
    const line = `${indent}if ${condition} {`;
    const [opening = "", inputs = ""] = getCaptures(CALL, condition) ?? [];
    // rustfmt breaks a long line that is not one call.
    if (line.length <= MAX_LINE_LENGTH || opening === "") return [line];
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
        return [`return ${this.getGivenValue(sentence)};`];
      case "stop":
        return [this.getResult() === "" ? "return;" : `return ${this.getResult()};`];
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

  /** What a `give` hands back, as the item provides it; a transition that reports events gives nothing else. */
  private getGivenValue(sentence: Sentence<"give">): string {
    const { item } = this.scope;
    if (this.isEventful) {
      throw new RangeError(`hyway cannot write "${item.phrase}" yet: it gives and reports events`);
    }
    const type = itemKinds.isPredicate(item.kind) ? typeNames.yesOrNo : (item.provides ?? "");
    const wanted = this.expressions.numbers.getProvided(item);
    return this.expressions.getGiven(sentence.value, type, wanted);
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
      return `${path} += ${this.expressions.getFitted(value, change.type, this.getKept(change))};`;
    }
    const given = this.expressions.getGiven(value, change.type, this.getKept(change));
    return `${path} = ${change.isOptional ? `Some(${given})` : given};`;
  }

  /** How the field's collection adds or drops an item at one of its ends. */
  private getEndMethod(field: string, verb: "push" | "pop", end: "first" | "last"): string {
    if (this.isDeque(field)) return `${verb}_${end === "first" ? "front" : "back"}`;
    if (end === "last") return verb;
    throw new RangeError(`hyway cannot ${verb} the first of "${field}" yet: it is not a deque`);
  }

  private getDeclaration(sentence: Sentence<"let">): string {
    const { numbers } = this.expressions;
    const type = getTypeOf(this.scope, sentence.value);
    const value = this.expressions.getGiven(sentence.value, type, "");
    numbers.locals.set(sentence.name, numbers.getNatural(sentence.value));
    if (typeNames.isList(type)) {
      numbers.localItems.set(sentence.name, numbers.getItemType(sentence.value));
    }
    this.scope.locals.set(sentence.name, type);
    // A list made item by item does not say what it is collected into, so the name says it.
    const isCollected = COLLECTED_KINDS.has(sentence.value.kind);
    const kept = isCollected ? ": Vec<_>" : "";
    return `let ${this.expressions.getPath(sentence.name)}${kept} = ${value};`;
  }

  /** Another transition done to the state; one that reports events hands them on. */
  private getDoStatement(sentence: Sentence<"do">): string {
    const { phrase, inputs } = sentence;
    const item = getDoneItem(this.scope.items, phrase);
    const values = this.expressions.getInputs(phrase, inputs, []).join(", ");
    const state = this.creation === null ? SELF : NEW_STATE;
    const call = `${state}.${this.expressions.getItemName(item)}(${values})`;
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
