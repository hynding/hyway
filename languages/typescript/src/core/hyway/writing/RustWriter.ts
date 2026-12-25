import { toPascalCase } from "../../patterns/naming-conventions/toPascalCase.js";
import type { HywayItem } from "../HywayItem.js";
import type { HywaySentence } from "../HywaySentence.js";
import { getCaptures } from "../parsing/getCaptures.js";
import { findCreation } from "./findCreation.js";
import { findNarrowedName } from "./findNarrowedName.js";
import { getAllSentences } from "./getAllSentences.js";
import { getDoneItem } from "./getDoneItem.js";
import { getFound } from "./getFound.js";
import { getRustPanicsSection } from "./getRustPanicsSection.js";
import { getRustRefusal } from "./getRustRefusal.js";
import { getTypeOf } from "./getTypeOf.js";
import type { HywayCreation } from "./HywayCreation.js";
import type { HywayScope } from "./HywayScope.js";
import { isEventful } from "./isEventful.js";
import { isLeavingBlock } from "./isLeavingBlock.js";
import { isStateless } from "./isStateless.js";
import { itemKinds } from "./itemKinds.js";
import { RustChanges } from "./RustChanges.js";
import { RustExpressions } from "./RustExpressions.js";
import { typeNames } from "./typeNames.js";

type Guard = NonNullable<HywaySentence["guard"]>;
type Sentence<Kind extends HywaySentence["kind"]> = Extract<HywaySentence, { kind: Kind }>;

const INDENT = "    ";
/** An item is a method, so it sits one level inside its `impl` and its body two. */
const BODY_DEPTH = 2;
const EVENTS = "!";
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
  private readonly changes: RustChanges;

  constructor(scope: HywayScope) {
    this.scope = scope;
    this.isTransition = itemKinds.isStateful(scope.item.kind);
    this.isEventful = isEventful(scope.items, scope.item.phrase);
    this.creation = findCreation(scope);
    this.expressions =
      this.creation === null
        ? new RustExpressions(scope, SELF, `${SELF}.${OPTIONS}`)
        : new RustExpressions(scope, NEW_STATE, OPTIONS);
    this.changes = new RustChanges(this.expressions);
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
      (input) => `${toSnakeCase(input.name)}: ${this.expressions.getInputType(item, input)}`,
    );
    const receiver = this.isTransition ? "&mut self" : "&self";
    const isMethod = this.creation === null && !isStateless(this.scope, item);
    const parameters = isMethod ? [receiver, ...inputs] : inputs;
    const providedType = this.getProvidedType();
    const provided = providedType === "" ? "" : ` -> ${providedType}`;
    const signature = `fn ${this.expressions.getItemName(item)}(${parameters.join(", ")})`;
    // A public method that only hands back a value is of no use to a caller who drops it.
    const isValueOnly = (!this.isTransition || this.creation !== null) && !item.isPrivate;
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
    const isEnded = result === "" || this.creation !== null || isLeavingBlock(sentences);
    return this.getEndedLines([
      ...(this.isEventful ? [`${indent}let mut events = Vec::new();`] : []),
      ...lines,
      ...(isEnded ? [] : [`${indent}return ${result};`]),
    ]);
  }

  /** A new state: the names worked out first, the state with every field, then the rest. */
  private getCreationLines(creation: HywayCreation): string[] {
    const indent = INDENT.repeat(BODY_DEPTH);
    const opening = this.getBlockLines(creation.opening, BODY_DEPTH);
    const built = this.getStartValue(creation);
    const isChanging = getAllSentences(creation.rest).some(({ kind }) => CHANGING_KINDS.has(kind));
    const keyword = isChanging ? "let mut" : "let";
    const isDone = creation.rest.length === 0 && this.getResult() === NEW_STATE;
    return [
      ...opening,
      isDone ? `${indent}return ${built};` : `${indent}${keyword} ${NEW_STATE} = ${built};`,
      ...this.getBlockLines(creation.rest, BODY_DEPTH),
      ...(isDone ? [] : [`${indent}return ${this.getResult()};`]),
    ];
  }

  /** A new state as code: what another creation gives, or every field put together. */
  private getStartValue({ start, sets }: HywayCreation): string {
    if (start !== null) return this.getStarted(start);
    const { fields } = this.scope.state;
    // A field taken from an input may be moved, so what still reads that input comes before it.
    const moved = fields.filter(
      ({ name, type }) => !sets.has(name) && !this.expressions.ownership.isCopied(type),
    );
    const entries = [...fields.filter((field) => !moved.includes(field)), ...moved].map((field) => {
      const sentence = sets.get(field.name);
      const key = toSnakeCase(field.name);
      return sentence === undefined ? key : `${key}: ${this.changes.getFirstValue(sentence)}`;
    });
    return `Self { ${entries.join(", ")} }`;
  }

  private getStarted({ phrase, inputs }: Sentence<"do">): string {
    if (isEventful(this.scope.items, phrase)) {
      throw new RangeError(`hyway cannot start with "${phrase}" yet: it reports events`);
    }
    const item = getFound(this.scope.items.get(phrase), `an item called "${phrase}"`);
    const values = this.expressions.getInputs(phrase, inputs, []).join(", ");
    return `Self::${this.expressions.getItemName(item)}(${values})`;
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
    if (sentence.kind === "each") return this.getEachLines(sentence, depth);
    if (!this.isTransition && STATE_KINDS.has(sentence.kind)) {
      throw new RangeError(`hyway cannot write "${sentence.text}" in "${this.scope.item.phrase}"`);
    }
    const narrowed = findNarrowedName(this.scope, sentence);
    // What a refusal with a guard asserts says when it refuses, so nothing stands around it.
    if (sentence.kind === "refuse" && narrowed === null) {
      return [`${indent}${this.getRefusal(sentence, sentence.guard)}`];
    }
    const statements = this.getStatements(sentence);
    if (sentence.guard === null) return statements.map((statement) => `${indent}${statement}`);
    const inner = statements.map((statement) => `${indent}${INDENT}${statement}`);
    if (narrowed !== null) return this.getPresentLines(narrowed, inner, depth);
    const { condition, word } = sentence.guard;
    return [
      `${indent}if ${this.expressions.getCondition(condition, word)} {`,
      ...inner,
      `${indent}}`,
    ];
  }

  /** The name holding what is there from here on, and what is done first when nothing is. */
  private getPresentLines(narrowed: string, inner: readonly string[], depth: number): string[] {
    const indent = INDENT.repeat(depth);
    const name = this.expressions.getPath(narrowed);
    // Nothing given for nothing is what `?` says, which Clippy asks for.
    const isPassedOn = inner.length === 1 && inner[0]?.trim() === "return None;";
    if (isPassedOn) return [`${indent}let ${name} = ${name}?;`];
    return [`${indent}let Some(${name}) = ${name} else {`, ...inner, `${indent}};`];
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
      return this.getPresentLines(narrowed, this.getBlockLines(only.sentences, depth + 1), depth);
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

  /** A block run once per item of a list or whole number of a run, whose name holds it meanwhile. */
  private getEachLines({ name, list, sentences }: Sentence<"each">, depth: number): string[] {
    const { expressions } = this;
    const [item, inner] = expressions.lists.withItem(name, list, () =>
      this.getBlockLines(sentences, depth + 1),
    );
    const items = expressions.getValue(list.kind === "range" ? list.from : list, "");
    const head =
      list.kind === "range"
        ? `${item} in ${items}..${expressions.getValue(list.to, "")}`
        : `&${item} in ${expressions.ownership.getBorrowed(items, list)}`;
    const indent = INDENT.repeat(depth);
    return [`${indent}for ${head} {`, ...inner, `${indent}}`];
  }

  /** A refusal: with a guard, an assertion of what must hold instead. */
  private getRefusal(sentence: Sentence<"refuse">, guard: Guard | null): string {
    const held =
      guard === null
        ? null
        : this.expressions.getCondition(guard.condition, guard.word === "when" ? "unless" : "when");
    return getRustRefusal(sentence, held, (value, type) => this.expressions.getValue(value, type));
  }

  /** One sentence as statements, without its guard. */
  private getStatements(sentence: Exclude<HywaySentence, { kind: "when" | "each" }>): string[] {
    if (sentence.kind === "refuse") return [this.getRefusal(sentence, null)];
    if (sentence.kind !== "add" && sentence.kind !== "set") return [this.getStatement(sentence)];
    return this.changes.getStatements(sentence);
  }

  private getStatement(
    sentence: Exclude<HywaySentence, { kind: "when" | "each" | "refuse" | "add" | "set" }>,
  ): string {
    switch (sentence.kind) {
      case "give":
        return `return ${this.getGivenValue(sentence)};`;
      case "stop":
        return this.getResult() === "" ? "return;" : `return ${this.getResult()};`;
      case "let":
        return this.getDeclaration(sentence);
      case "do":
        return this.getDoStatement(sentence);
      case "emit":
        return this.getEmitStatement(sentence);
      case "unknown":
        throw new RangeError(`hyway cannot read this sentence yet: "${sentence.text}"`);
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

  private getDeclaration(sentence: Sentence<"let">): string {
    const { numbers, lists } = this.expressions;
    const type = getTypeOf(this.scope, sentence.value);
    const unmade = lists.findUnmade(sentence.name, sentence.value);
    const value = unmade ?? this.expressions.getGiven(sentence.value, type, "");
    numbers.locals.set(sentence.name, numbers.getNatural(sentence.value));
    if (typeNames.isList(type)) {
      numbers.localItems.set(sentence.name, numbers.getItemType(sentence.value));
    }
    this.scope.locals.set(sentence.name, type);
    if (unmade !== null) return unmade;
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
