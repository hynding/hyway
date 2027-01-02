import { toCamelCase } from "../../patterns/naming-conventions/toCamelCase.js";
import type { HywayField } from "../HywayField.js";
import type { HywayItem } from "../HywayItem.js";
import { getConstants } from "./getConstants.js";
import { getDefaultExpressions } from "./getDefaultExpressions.js";
import { getTypeScriptDocLines } from "./getTypeScriptDocLines.js";
import type { HywayGame } from "./HywayGame.js";
import { isEventful } from "./isEventful.js";
import type { TypeScriptExpressions } from "./TypeScriptExpressions.js";
import { typeNames } from "./typeNames.js";

type Constant = ReturnType<typeof getConstants>[number];

const INDENT = "  ";
/** The layout name of what a transition with events returns, and what it is when the layout has none. */
const RESULT = "result";
const DEFAULT_RESULT = "TickResult";
const EVENTS = "!";
const DEFAULTS_DOC =
  "The options a game has unless told otherwise; spread them under the ones to change.";

/**
 * Writes the types a game file defines as TypeScript: a choice as a union of its words, the
 * options, shapes and the state as interfaces, the events as a union of objects told apart by
 * `type`, the options' defaults as a constant, and what a transition with events returns.
 */
export class TypeScriptTypes {
  private readonly game: HywayGame;
  private readonly expressions: TypeScriptExpressions;
  private readonly writers: Readonly<Record<string, (item: HywayItem) => string[][]>>;

  constructor(game: HywayGame, expressions: TypeScriptExpressions) {
    this.game = game;
    this.expressions = expressions;
    this.writers = {
      "|": (item) => [this.getChoiceLines(item)],
      "*": (item) => [this.getShapeLines(item), this.getDefaultsLines(item)],
      "!": (item) => [this.getEventsLines(item)],
      $: (item) => [this.getShapeLines(item), ...this.getResultBlocks(item)],
      "@": (item) => [this.getShapeLines(item)],
    };
  }

  /** Each constant as its lines, then each type, in the order the game file defines them. */
  getBlocks(): string[][] {
    const types = this.game.file.items.flatMap((item) => this.writers[item.kind]?.(item) ?? []);
    return [...this.getConstantBlocks(), ...types];
  }

  private getConstantBlocks(): string[][] {
    return getConstants(this.game).map((constant) => [
      ...getTypeScriptDocLines(constant.description, ""),
      ...this.getConstantLines(constant),
    ]);
  }

  private getConstantLines({ name, value, made, rows, type, isPublic }: Constant): string[] {
    const declared = `${isPublic ? "export " : ""}const ${name}`;
    if (made !== null) {
      const held = this.expressions.getValue(made, "");
      return [`${declared}: ${this.expressions.getTypeName(type)} = ${held};`];
    }
    if (rows.length === 0) return [`${declared} = ${value};`];
    const lines = rows.map((row) => `${INDENT}${this.expressions.getValue(row, "")},`);
    return [`${declared}: readonly ${this.expressions.getTypeName(type)} = [`, ...lines, "];"];
  }

  /** The type's doc comment, then its declaration from `export` to `rest`. */
  private getDeclared(item: HywayItem, keyword: string, rest: string): string[] {
    const name = this.expressions.getTypeName(item.phrase);
    return [...getTypeScriptDocLines(item.description, ""), `export ${keyword} ${name}${rest}`];
  }

  private getChoiceLines(item: HywayItem): string[] {
    const words = item.fields.map((word) => `"${toCamelCase(word.name)}"`);
    return this.getDeclared(item, "type", ` = ${words.join(" | ")};`);
  }

  private getFieldLines(field: HywayField): string[] {
    const about = field.keys.about === undefined ? [] : [field.keys.about];
    const type = this.expressions.getTypeName(field.type);
    return [
      ...getTypeScriptDocLines(about, INDENT),
      `${INDENT}${toCamelCase(field.name)}: ${type};`,
    ];
  }

  private getShapeLines(item: HywayItem): string[] {
    const fields = item.fields.flatMap((field) => this.getFieldLines(field));
    return [...this.getDeclared(item, "interface", " {"), ...fields, "}"];
  }

  /** The value each option has unless a caller says otherwise. */
  private getDefaultsLines(item: HywayItem): string[] {
    const { map } = this.game;
    const values = item.fields.map((field) => {
      const values = getDefaultExpressions(field)
        .map((value) => this.expressions.getValue(value, typeNames.getItem(field.type)))
        .join(", ");
      const isList = typeNames.isList(field.type);
      return `${INDENT}${toCamelCase(field.name)}: ${isList ? `[${values}]` : values},`;
    });
    const type = this.expressions.getTypeName(item.phrase);
    const name = map.naming.constant(`default ${item.phrase}`);
    return [`/** ${DEFAULTS_DOC} */`, `export const ${name}: ${type} = {`, ...values, "};"];
  }

  private getEventsLines(item: HywayItem): string[] {
    const events = item.fields.map((event) => {
      const fields = event.fields.map(
        (field) => `${toCamelCase(field.name)}: ${this.expressions.getTypeName(field.type)}`,
      );
      const pairs = [`type: "${toCamelCase(event.name)}"`, ...fields];
      return `${INDENT}| { ${pairs.join("; ")} }`;
    });
    return [
      ...this.getDeclared(item, "type", " ="),
      ...events.slice(0, -1),
      `${events.at(-1) ?? ""};`,
    ];
  }

  /** What a transition that reports events returns, when the game has one. */
  private getResultBlocks(state: HywayItem): string[][] {
    const { items, names } = this.game;
    const events = this.game.file.items.find((item) => item.kind === EVENTS);
    const isReporting = [...items.keys()].some((phrase) => isEventful(items, phrase));
    if (events === undefined || !isReporting) return [];
    const list = this.expressions.getTypeName(typeNames.toList(events.phrase));
    return [
      [
        `export interface ${names[RESULT] ?? DEFAULT_RESULT} {`,
        `${INDENT}state: ${this.expressions.getTypeName(state.phrase)};`,
        `${INDENT}events: ${list};`,
        "}",
      ],
    ];
  }
}
