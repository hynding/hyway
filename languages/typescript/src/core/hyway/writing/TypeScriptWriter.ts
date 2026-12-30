import { toCamelCase } from "../../patterns/naming-conventions/toCamelCase.js";
import type { HywayItem } from "../HywayItem.js";
import type { HywaySentence } from "../HywaySentence.js";
import { findCreation } from "./findCreation.js";
import { findNarrowedName } from "./findNarrowedName.js";
import { getAllSentences } from "./getAllSentences.js";
import { getChangeRuns } from "./getChangeRuns.js";
import { getDoneItem } from "./getDoneItem.js";
import { getFound } from "./getFound.js";
import { getPresentNames } from "./getPresentNames.js";
import { getSiftedLists } from "./getSiftedLists.js";
import { getTypeOf } from "./getTypeOf.js";
import { getTypeScriptBlock } from "./getTypeScriptBlock.js";
import { getTypeScriptChange } from "./getTypeScriptChange.js";
import { getTypeScriptDocLines } from "./getTypeScriptDocLines.js";
import { getTypeScriptDrawing } from "./getTypeScriptDrawing.js";
import { getTypeScriptHandedType } from "./getTypeScriptHandedType.js";
import { getTypeScriptRefusal } from "./getTypeScriptRefusal.js";
import { getWithLocals } from "./getWithLocals.js";
import type { HywayCreation } from "./HywayCreation.js";
import type { HywayScope } from "./HywayScope.js";
import { isDirect } from "./isDirect.js";
import { isEventful } from "./isEventful.js";
import { isLeavingBlock } from "./isLeavingBlock.js";
import { isStateless } from "./isStateless.js";
import { itemKinds } from "./itemKinds.js";
import { TypeScriptExpressions } from "./TypeScriptExpressions.js";
import { typeNames } from "./typeNames.js";
import { TypeScriptSifts } from "./TypeScriptSifts.js";

type Guard = NonNullable<HywaySentence["guard"]>;
type Sentence<Kind extends HywaySentence["kind"]> = Extract<HywaySentence, { kind: Kind }>;

const INDENT = "  ";
const EVENTS = "!";
const STATE = "state";
const OPTIONS = "options";
/** The sentences that give the state a new value. */
const CHANGING_KINDS: ReadonlySet<string> = new Set(["add", "set", "do"]);
/** The last word of a state's phrase (`game state`), dropped to name the state as it changes. */
const STATE_WORD = / state$/;
/** The layout name of what a transition with events returns, and what it is when the layout has none. */
const RESULT = "result";
const DEFAULT_RESULT = "TickResult";

/**
 * Writes an item as a TypeScript function. A function or predicate reads the state. A
 * transition gives the next state and never changes the one it takes: when its changes all
 * come at its end it returns the next state built once; otherwise it keeps the state in a
 * variable that each change replaces, in the order written. A transition that reports events
 * returns them with the state. A yes or no that a transition provides is not written: a
 * caller reads it as whether the state changed.
 */
export class TypeScriptWriter {
  private readonly scope: HywayScope;
  private readonly isTransition: boolean;
  private readonly isEventful: boolean;
  private readonly isStepped: boolean;
  /** How the item starts a new state, when it does: it then takes no state. */
  private readonly creation: HywayCreation | null;
  /** Whether a stepped transition changes the state at all, or only reads it and reports. */
  private readonly isChanging: boolean;
  /** The variable the state is read through. */
  private readonly stateName: string;
  private readonly expressions: TypeScriptExpressions;
  private readonly sifts: TypeScriptSifts;

  constructor(scope: HywayScope) {
    const { item, state } = scope;
    this.scope = scope;
    this.isTransition = itemKinds.isStateful(item.kind);
    this.isEventful = isEventful(scope.items, item.phrase);
    this.creation = findCreation(scope);
    const isCreating = this.creation !== null;
    this.isStepped = this.isTransition && (isCreating || !isDirect(scope.items, item.sentences));
    const changed = this.creation?.rest ?? item.sentences;
    this.isChanging =
      this.isStepped && getAllSentences(changed).some(({ kind }) => CHANGING_KINDS.has(kind));
    const isRenamed = this.isChanging || isCreating || itemKinds.isBoard(item.kind);
    this.stateName = isRenamed ? toCamelCase(state.phrase.replace(STATE_WORD, "")) : STATE;
    const optionsPath = isCreating ? OPTIONS : `${this.stateName}.${OPTIONS}`;
    this.expressions = new TypeScriptExpressions(scope, this.stateName, optionsPath);
    this.sifts = new TypeScriptSifts(scope, this.expressions);
  }

  writeItem(): string {
    const { item, state } = this.scope;
    const doc = getTypeScriptDocLines(item.description, "");
    if (item.native.typescript !== undefined) return [...doc, ...item.native.typescript].join("\n");
    const getType = (type: string): string =>
      getTypeScriptHandedType(this.scope, this.expressions, type);
    const inputs = item.inputs.map(({ name, type }) => `${toCamelCase(name)}: ${getType(type)}`);
    const taken = `${STATE}: ${this.expressions.getTypeName(state.phrase)}`;
    const isTaking = this.creation === null && !isStateless(this.scope, item);
    const parameters = isTaking ? [taken, ...inputs] : inputs;
    const name = this.expressions.getItemName(item);
    const provided = getType(this.getProvidedType());
    return [
      ...doc,
      `${item.isPrivate ? "" : "export "}function ${name}(${parameters.join(", ")}): ${provided} {`,
      ...(this.isStepped ? this.getSteppedLines() : this.getDirectLines()),
      "}",
    ].join("\n");
  }

  /** The lines of the item's sentences alone, for a function that something else opens and ends. */
  writeSentences(): string[] {
    return this.getBlockLines(this.scope.item.sentences, 1);
  }

  private getProvidedType(): string {
    const { item, state, names } = this.scope;
    if (this.isEventful) return names[RESULT] ?? DEFAULT_RESULT;
    if (this.isTransition) return state.phrase;
    return itemKinds.isPredicate(item.kind) ? typeNames.yesOrNo : (item.provides ?? "");
  }

  /** What a transition returns: the state, with the events when it reports any. */
  private getResult(): string {
    const state = this.stateName === STATE ? STATE : `${STATE}: ${this.stateName}`;
    return this.isEventful ? `{ ${state}, events }` : this.stateName;
  }

  /**
   * A function's sentences as they come; for a transition, each guard that leaves, then the
   * state with every change applied.
   */
  private getDirectLines(): string[] {
    const { sentences } = this.scope.item;
    if (!this.isTransition) return this.getBlockLines(sentences, 1);
    const changes: string[] = [];
    const lines: string[] = [];
    for (const sentence of sentences) {
      if (sentence.kind === "add" || sentence.kind === "set") {
        changes.push(this.getChangeEntry(sentence));
      } else if (sentence.guard !== null) {
        lines.push(...this.getGuardedLines(sentence.guard, [`return ${STATE};`], 1));
      }
    }
    const next = changes.length === 0 ? STATE : `{ ...${STATE}, ${changes.join(", ")} }`;
    return [...lines, `${INDENT}return ${next};`];
  }

  private getSteppedLines(): string[] {
    const { sentences } = this.scope.item;
    // A state another creation gives and nothing changes is returned as it is given.
    const isStarted = this.creation !== null && this.creation.start !== null;
    const isHandedOn = isStarted && this.creation.rest.length === 0;
    const isLeft = isHandedOn || isLeavingBlock(sentences);
    const taken = this.isChanging ? [`${INDENT}let ${this.stateName} = ${STATE};`] : [];
    return [
      ...(this.isEventful ? [this.getEventsLine()] : []),
      ...(this.creation === null
        ? [...taken, ...this.getBlockLines(sentences, 1)]
        : this.getCreationLines(this.creation)),
      ...(isLeft ? [] : [`${INDENT}return ${this.getResult()};`]),
    ];
  }

  /** A new state: the names worked out first, the state with every field, then the rest. */
  private getCreationLines(creation: HywayCreation): string[] {
    const opening = this.getBlockLines(creation.opening, 1);
    if (creation.start !== null) {
      return [...opening, ...this.getStartedLines(creation.start, creation.rest)];
    }
    const entries = this.scope.state.fields.map((field) => {
      const sentence = creation.sets.get(field.name);
      return sentence === undefined ? toCamelCase(field.name) : this.getChangeEntry(sentence);
    });
    const keyword = this.isChanging ? "let" : "const";
    const type = this.expressions.getTypeName(this.scope.state.phrase);
    return [
      ...opening,
      `${INDENT}${keyword} ${this.stateName}: ${type} = { ${entries.join(", ")} };`,
      ...this.getBlockLines(creation.rest, 1),
    ];
  }

  /** A new state that another creation gives, handed on as it is or changed from there. */
  private getStartedLines(start: Sentence<"do">, rest: readonly HywaySentence[]): string[] {
    const { phrase, inputs } = start;
    if (isEventful(this.scope.items, phrase)) {
      throw new RangeError(`hyway cannot start with "${phrase}" yet: it reports events`);
    }
    const item = getFound(this.scope.items.get(phrase), `an item called "${phrase}"`);
    const values = this.expressions.getInputs(phrase, inputs, []).join(", ");
    const keyword = this.isChanging ? "let" : "const";
    const call = `${this.expressions.getItemName(item)}(${values})`;
    if (rest.length === 0) {
      return [`${INDENT}return ${this.isEventful ? `{ ${STATE}: ${call}, events }` : call};`];
    }
    return [`${INDENT}${keyword} ${this.stateName} = ${call};`, ...this.getBlockLines(rest, 1)];
  }

  /** The list a transition collects its events in. */
  private getEventsLine(): string {
    const type = this.expressions.getTypeName(this.getEvents().phrase);
    return `${INDENT}const events: ${type}[] = [];`;
  }

  private getEvents(): HywayItem {
    const events = [...this.scope.items.values()].find((item) => item.kind === EVENTS);
    return getFound(events, "the events the game reports");
  }

  private getBlockLines(sentences: readonly HywaySentence[], depth: number): string[] {
    const sifted = getSiftedLists(this.scope, sentences);
    return getChangeRuns(this.scope.items, sentences).flatMap((sentence) => {
      if (Array.isArray(sentence)) return this.getChangeLines(sentence, depth);
      const sift = sifted.get(sentence);
      if (sift === null) return [];
      if (sift !== undefined) return this.sifts.getLines(sift, depth);
      const lines = this.getSentenceLines(sentence, depth);
      const narrowed = findNarrowedName(this.scope, sentence);
      if (narrowed !== null) {
        const type = this.scope.locals.get(narrowed) ?? "";
        this.scope.locals.set(narrowed, typeNames.getPresent(type));
      }
      return lines;
    });
  }

  /** Changes that do not depend on one another, made at once so that the state is copied once. */
  private getChangeLines(changes: readonly Sentence<"add" | "set">[], depth: number): string[] {
    const [first] = changes;
    if (!this.isStepped && first !== undefined) return this.getStateStatements(first);
    const entries = changes.map((change) => this.getChangeEntry(change)).join(", ");
    return [`${INDENT.repeat(depth)}${this.stateName} = { ...${this.stateName}, ${entries} };`];
  }

  private getSentenceLines(sentence: HywaySentence, depth: number): string[] {
    if (sentence.kind === "when") return this.getWhenLines(sentence, depth);
    if (sentence.kind === "each") return this.getEachLines(sentence, depth);
    const statements =
      sentence.kind === "refuse"
        ? [getTypeScriptRefusal(sentence, (value, type) => this.expressions.getValue(value, type))]
        : this.getStatements(sentence);
    if (sentence.guard !== null) return this.getGuardedLines(sentence.guard, statements, depth);
    return statements.map((statement) => `${INDENT.repeat(depth)}${statement}`);
  }

  private getGuardedLines(guard: Guard, statements: readonly string[], depth: number): string[] {
    const condition = this.expressions.getCondition(guard.condition, guard.word);
    return getTypeScriptBlock(`if (${condition})`, statements, depth);
  }

  private getWhenLines(sentence: Sentence<"when">, depth: number): string[] {
    const indent = INDENT.repeat(depth);
    const { scope, expressions } = this;
    const lines = sentence.branches.flatMap(({ condition, sentences }, index) => {
      const asked =
        condition === null ? "" : `if (${expressions.getCondition(condition, "when")}) `;
      const head = `${index === 0 ? "" : "} else "}${asked}{`;
      // What the condition says is there is no longer maybe nothing inside the branch.
      const block = getWithLocals(scope, getPresentNames(scope, condition), () =>
        this.getBlockLines(sentences, depth + 1),
      );
      return [`${indent}${head}`, ...block];
    });
    return [...lines, `${indent}}`];
  }

  /** A block run once per item of a list or whole number of a run, whose name holds it meanwhile. */
  private getEachLines({ name, list, sentences }: Sentence<"each">, depth: number): string[] {
    const { scope, expressions } = this;
    const item = { name, type: typeNames.getItem(getTypeOf(scope, list)) };
    const [path, inner] = getWithLocals(scope, [item], () => [
      expressions.getPath(name),
      this.getBlockLines(sentences, depth + 1),
    ]);
    const head =
      list.kind === "range"
        ? `let ${path} = ${expressions.getValue(list.from, "")}; ${path} < ${expressions.getValue(list.to, "")}; ${path}++`
        : `const ${path} of ${expressions.getValue(list, "")}`;
    const indent = INDENT.repeat(depth);
    return [`${indent}for (${head}) {`, ...inner, `${indent}}`];
  }

  /** One sentence as statements, without its guard. */
  private getStatements(
    sentence: Exclude<HywaySentence, { kind: "when" | "each" | "refuse" }>,
  ): string[] {
    switch (sentence.kind) {
      case "give":
        return [`return ${this.getGivenValue(sentence)};`];
      case "let":
        return [this.expressions.getDeclaration(sentence.name, sentence.value)];
      case "draw":
        return [getTypeScriptDrawing(this.scope, this.expressions, sentence)];
      case "unknown":
        throw new RangeError(`hyway cannot read this sentence yet: "${sentence.text}"`);
      case "add":
      case "set":
      case "stop":
      case "do":
      case "emit":
        return this.getStateStatements(sentence);
    }
  }

  /** What a `give` hands back: the state of a transition, whose yes or no is not written. */
  private getGivenValue({ value }: Sentence<"give">): string {
    if (this.isTransition) return this.getResult();
    return this.expressions.getValue(value, this.getProvidedType());
  }

  /** A sentence only a transition that changes step by step may hold. */
  private getStateStatements(sentence: Sentence<"add" | "set" | "stop" | "do" | "emit">): string[] {
    const state = this.stateName;
    if (!this.isStepped) {
      throw new RangeError(`hyway cannot write "${sentence.text}" in "${this.scope.item.phrase}"`);
    }
    switch (sentence.kind) {
      case "stop":
        return [`return ${this.getResult()};`];
      case "do":
        return this.getDoStatements(sentence);
      case "emit":
        return [this.getEmitStatement(sentence)];
      case "add":
      case "set":
        return [`${state} = { ...${state}, ${this.getChangeEntry(sentence)} };`];
    }
  }

  private getChangeEntry(sentence: Sentence<"add" | "set">): string {
    const { scope, expressions, stateName } = this;
    return getTypeScriptChange({ scope, expressions, stateName }, sentence);
  }

  /** Another transition done to the state; one that reports events hands them on. */
  private getDoStatements(sentence: Sentence<"do">): string[] {
    const { phrase, inputs } = sentence;
    const state = this.stateName;
    const item = getDoneItem(this.scope.items, phrase);
    const values = [state, ...this.expressions.getInputs(phrase, inputs, [])].join(", ");
    const call = `${this.expressions.getItemName(item)}(${values})`;
    if (!isEventful(this.scope.items, phrase)) return [`${state} = ${call};`];
    const result = `${toCamelCase(phrase)}Result`;
    return [
      `const ${result} = ${call};`,
      `${state} = ${result}.state;`,
      `events.push(...${result}.events);`,
    ];
  }

  private getEmitStatement(sentence: Sentence<"emit">): string {
    const { fields } = this.getEvents();
    const types = fields.find((field) => field.name === sentence.event)?.keys ?? {};
    const pairs = sentence.pairs.map((pair) => {
      const key = toCamelCase(pair.name);
      const value = this.expressions.getValue(pair.value, types[pair.name] ?? "");
      return key === value ? key : `${key}: ${value}`;
    });
    return `events.push({ ${[`type: "${toCamelCase(sentence.event)}"`, ...pairs].join(", ")} });`;
  }
}
