import { toPascalCase } from "../../patterns/naming-conventions/toPascalCase.js";
import type { HywayExpression } from "../HywayExpression.js";
import type { HywayField } from "../HywayField.js";
import type { HywayItem } from "../HywayItem.js";
import { getConstants } from "./getConstants.js";
import { getDefaultExpressions } from "./getDefaultExpressions.js";
import { getRustDerives } from "./getRustDerives.js";
import type { HywayGame } from "./HywayGame.js";
import type { RustExpressions } from "./RustExpressions.js";
import { typeNames } from "./typeNames.js";

type Constant = ReturnType<typeof getConstants>[number];

/** How a number is turned into another type. */
const TURNED = /::(?:try_)?from\(/;
const INDENT = "    ";
/** Inside the function of an `impl`, and inside the value that function builds. */
const BODY_INDENT = `${INDENT}${INDENT}`;
const VALUE_INDENT = `${BODY_INDENT}${INDENT}`;
const LANGUAGE = "rust";

const toSnakeCase = (phrase: string): string => phrase.replaceAll(" ", "_");

/**
 * Writes the types a game file defines as Rust: a choice as an enum of its words, the
 * options, shapes and the state as structs with public fields, the events as an enum whose
 * variants carry their fields, and the options' defaults as `Default`.
 */
export class RustTypes {
  private readonly game: HywayGame;
  private readonly expressions: RustExpressions;
  private readonly writers: Readonly<Record<string, (item: HywayItem) => string[][]>>;

  constructor(game: HywayGame, expressions: RustExpressions) {
    this.game = game;
    this.expressions = expressions;
    this.writers = {
      "|": (item) => [this.getEnumLines(item, (word) => `${this.getVariant(word)},`)],
      "*": (item) => [this.getStructLines(item), this.getDefaultLines(item)],
      "!": (item) => [this.getEnumLines(item, (event) => `${this.getEvent(event)},`)],
      $: (item) => [this.getStructLines(item)],
      "@": (item) => [this.getStructLines(item)],
    };
  }

  /** Each constant as its lines, then each type, in the order the game file defines them. */
  getBlocks(): string[][] {
    const types = this.game.file.items.flatMap((item) => this.writers[item.kind]?.(item) ?? []);
    return [...this.getConstantBlocks(), ...types];
  }

  private getConstantBlocks(): string[][] {
    return getConstants(this.game).map((constant) => [
      ...constant.description.map((line) => `/// ${line}`),
      ...this.getConstantLines(constant),
    ]);
  }

  private getConstantLines(constant: Constant): string[] {
    const { name, value, made, rows, type, isPublic } = constant;
    const declared = `${isPublic ? "pub " : ""}const ${name}`;
    const written = this.expressions.getTypeName(typeNames.getItem(type));
    if (made !== null) return [`${declared}: ${written} = ${this.getHeld(constant, made)};`];
    if (rows.length === 0) return [`${declared}: ${written} = ${value};`];
    const lines = rows.map((row) => `${INDENT}${this.getHeld(constant, row)},`);
    return [`${declared}: [${written}; ${rows.length}] = [`, ...lines, "];"];
  }

  /**
   * What a constant holds. Throws a RangeError where a number in it would be turned into another
   * type, which Rust does only while a game runs.
   */
  private getHeld({ phrase }: Constant, held: HywayExpression): string {
    const code = this.expressions.getValue(held, "");
    if (!TURNED.test(code)) return code;
    throw new RangeError(
      `hyway cannot write "${phrase}" in rust: a constant cannot turn a whole number into another type`,
    );
  }

  /** The type's doc comment and derives, then its declaration up to its opening brace. */
  private getDeclared(item: HywayItem, keyword: string): string[] {
    return [
      ...item.description.map((line) => `/// ${line}`),
      `#[derive(${getRustDerives(this.game, item).join(", ")})]`,
      `pub ${keyword} ${this.expressions.getTypeName(item.phrase)} {`,
    ];
  }

  private getVariant(word: HywayField): string {
    return word.keys[LANGUAGE] ?? toPascalCase(word.name);
  }

  private getFieldType(field: HywayField): string {
    return field.keys[LANGUAGE] ?? this.expressions.getTypeName(field.type);
  }

  /** An event as a variant: its name alone, or with the fields it carries. */
  private getEvent(event: HywayField): string {
    const fields = event.fields.map(
      (field) => `${toSnakeCase(field.name)}: ${this.getFieldType(field)}`,
    );
    const name = toPascalCase(event.name);
    return fields.length === 0 ? name : `${name} { ${fields.join(", ")} }`;
  }

  private getEnumLines(item: HywayItem, getLine: (field: HywayField) => string): string[] {
    const variants = item.fields.map((field) => `${INDENT}${getLine(field)}`);
    return [...this.getDeclared(item, "enum"), ...variants, "}"];
  }

  private getStructLines(item: HywayItem): string[] {
    const fields = item.fields.flatMap((field) => [
      ...(field.keys.about === undefined ? [] : [`${INDENT}/// ${field.keys.about}`]),
      `${INDENT}pub ${toSnakeCase(field.name)}: ${this.getFieldType(field)},`,
    ]);
    return [...this.getDeclared(item, "struct"), ...fields, "}"];
  }

  /** The value each option has unless a caller says otherwise. */
  private getDefaultLines(item: HywayItem): string[] {
    const values = item.fields.map((field) => {
      const isList = typeNames.isList(field.type);
      const itemType = typeNames.getItem(field.type);
      const wanted = this.expressions.numbers.getKept(itemType, field.keys.rust);
      const values = getDefaultExpressions(field)
        .map((value) => this.expressions.getGiven(value, itemType, wanted))
        .join(", ");
      return `${VALUE_INDENT}${toSnakeCase(field.name)}: ${isList ? `vec![${values}]` : values},`;
    });
    return [
      `impl Default for ${this.expressions.getTypeName(item.phrase)} {`,
      `${INDENT}fn default() -> Self {`,
      `${BODY_INDENT}Self {`,
      ...values,
      `${BODY_INDENT}}`,
      `${INDENT}}`,
      "}",
    ];
  }
}
