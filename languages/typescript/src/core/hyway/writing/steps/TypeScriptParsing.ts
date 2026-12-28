import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import type { HywayField } from "../../HywayField.js";
import type { HywayItem } from "../../HywayItem.js";
import type { HywayGame } from "../HywayGame.js";
import type { TypeScriptExpressions } from "../TypeScriptExpressions.js";
import { typeNames } from "../typeNames.js";
import { getPatternParts } from "./getPatternParts.js";
import { getTypeScriptShapeTable } from "./getTypeScriptShapeTable.js";
import { getWithArticle } from "./getWithArticle.js";
import { getWrittenPatterns } from "./getWrittenPatterns.js";
import { getWrittenWord } from "./getWrittenWord.js";
import type { HywayParsingEntry } from "./HywayParsingEntry.js";
import { isNamedShape } from "./isNamedShape.js";
import { typeScriptParsingNames } from "./typeScriptParsingNames.js";

const CHOICE = "|";
const EVENTS = "!";
const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;
const OPTIONS_DOC =
  "Reads a two-column table of option names and values; the rest keep their defaults.";
const COUNT_TABLE = typeScriptParsingNames.getTableReaderName(typeNames.count);
const COUNT_TABLE_LINES = [
  '/** Reads the step\'s table of numbers, row by row; "." is 0. */',
  `export function ${COUNT_TABLE}(table: DataTable): number[][] {`,
  'return table.raw().map((row) => row.map((text) => (text === "." ? 0 : Number(text))));',
  "}",
];

const COUNT_ROWS_LINES = [
  '/** Reads rows of numbers: "/" stands between rows, "," between the numbers of one and "." is 0. */',
  `export function ${typeScriptParsingNames.rows}(text: string): number[][] {`,
  'if (text === "") return [];',
  'const read = (cell: string): number => (cell === "." ? 0 : Number(cell));',
  'return text.split("/").map((row) => row.split(",").map(read));',
  "}",
];

const toConstantName = (phrase: string): string => phrase.toUpperCase().replaceAll(" ", "_");
const toKey = (name: string): string => (IDENTIFIER.test(name) ? name : `"${name}"`);

/** How an option's value is read from the text a table holds it as. */
const getOptionValue = (field: HywayField): string => {
  if (typeNames.isNumber(field.type)) return "Number(value)";
  if (field.type === typeNames.yesOrNo) return 'value === "true"';
  throw new RangeError(`hyway cannot read the option "${field.name}" from a table yet`);
};

/**
 * Writes what a game's TypeScript parsing module may hold: a reader of the options table,
 * a reader and a writer for each choice, a writer for the events, and a reader and a writer
 * for each type a step says how to write.
 */
export class TypeScriptParsing {
  private readonly game: HywayGame;
  private readonly expressions: TypeScriptExpressions;

  constructor(game: HywayGame, expressions: TypeScriptExpressions) {
    this.game = game;
    this.expressions = expressions;
  }

  getEntries(): HywayParsingEntry[] {
    const items = [...this.game.items.values()];
    return [
      this.getOptions(),
      ...items.filter((item) => item.kind === CHOICE).flatMap((item) => this.getChoice(item)),
      ...items.filter((item) => item.kind === EVENTS).map((item) => this.getEvents(item)),
      ...[...getWrittenPatterns(this.game)].flatMap(([type, pattern]) =>
        this.getPatterned(type, pattern),
      ),
      { name: COUNT_TABLE, getLines: () => COUNT_TABLE_LINES },
      { name: typeScriptParsingNames.rows, getLines: () => COUNT_ROWS_LINES },
      ...items
        .filter(isNamedShape)
        .map((item) =>
          getTypeScriptShapeTable(this.game, item, this.expressions.getTypeName(item.phrase)),
        ),
    ];
  }

  private getOptions(): HywayParsingEntry {
    const { options } = this.game;
    const type = this.expressions.getTypeName(options.phrase);
    const getReaders = (): string[] =>
      options.fields.map(
        (field) =>
          `${toKey(field.name)}: (value) => ({ ${toCamelCase(field.name)}: ${getOptionValue(field)} }),`,
      );
    return {
      name: typeScriptParsingNames.options,
      getLines: () => [
        `const OPTION_READERS: Partial<Record<string, (value: string) => Partial<${type}>>> = {`,
        ...getReaders(),
        "};",
        "",
        `/** ${OPTIONS_DOC} */`,
        `export function ${typeScriptParsingNames.options}(table: DataTable): ${type} {`,
        `return table.raw().reduce<${type}>((options, row) => {`,
        "const [name, value] = getRequiredItems(row, 0, 2);",
        "const read = OPTION_READERS[name];",
        'if (read === undefined) throw new Error(`unknown option "${name}"`);',
        "return { ...options, ...read(value) };",
        `}, DEFAULT_${toConstantName(options.phrase)});`,
        "}",
      ],
    };
  }

  private getChoice(item: HywayItem): HywayParsingEntry[] {
    const type = this.expressions.getTypeName(item.phrase);
    const words = `${toConstantName(item.phrase)}_WORDS`;
    const reader = typeScriptParsingNames.getReaderName(item.phrase);
    const table = typeScriptParsingNames.getTableReaderName(item.phrase);
    const read = item.fields.map(
      (word) => `${toKey(getWrittenWord(word))}: "${toCamelCase(word.name)}"`,
    );
    return [
      {
        name: reader,
        getLines: () => [
          `const ${words}: Partial<Record<string, ${type}>> = { ${read.join(", ")} };`,
          "",
          `/** Reads ${getWithArticle(item.phrase)} as a scenario writes it. */`,
          `export function ${reader}(text: string): ${type} {`,
          `const word = ${words}[text];`,
          `if (word === undefined) throw new Error(\`unknown ${item.phrase} "\${text}"\`);`,
          "return word;",
          "}",
        ],
      },
      this.getNamed(item, type, ""),
      {
        name: table,
        getLines: () => [
          `/** Reads the step's table, row by row, as a scenario writes each ${item.phrase}. */`,
          `export function ${table}(table: DataTable): ${type}[][] {`,
          `return table.raw().map((row) => row.map(${reader}));`,
          "}",
        ],
      },
    ];
  }

  /** The writer of a choice's words; of an event's kind when `member` is its `.type`. */
  private getNamed(item: HywayItem, type: string, member: string): HywayParsingEntry {
    const names = `${toConstantName(item.phrase)}_NAMES`;
    const value = toCamelCase(item.phrase);
    const keys = member === "" ? type : `${type}["type"]`;
    const pairs = item.fields.map((word) => `${toCamelCase(word.name)}: "${getWrittenWord(word)}"`);
    const writer = typeScriptParsingNames.getWriterName({ base: item.phrase, kind: "choice" });
    return {
      name: writer,
      getLines: () => [
        `const ${names}: Record<${keys}, string> = { ${pairs.join(", ")} };`,
        "",
        `/** Writes ${getWithArticle(item.phrase)} as a scenario writes it. */`,
        `export function ${writer}(${value}: ${type}): string {`,
        `return ${names}[${value}${member}];`,
        "}",
      ],
    };
  }

  private getEvents(item: HywayItem): HywayParsingEntry {
    return this.getNamed(item, this.expressions.getTypeName(item.phrase), ".type");
  }

  /** The reader and the writer of a patterned type; a pattern that cannot be read fails when written. */
  private getPatterned(base: string, pattern: string): HywayParsingEntry[] {
    const names = [
      typeScriptParsingNames.getReaderName(base),
      typeScriptParsingNames.getWriterName({ base, kind: "pattern" }),
    ];
    return names.map((name, index) => ({
      name,
      getLines: () => this.getPatternedNow(base, pattern)[index]?.getLines() ?? [],
    }));
  }

  private getPatternedNow(base: string, pattern: string): HywayParsingEntry[] {
    const type = this.expressions.getTypeName(base);
    const { names, separator } = getPatternParts(pattern);
    const fields = names.map((name) => toCamelCase(name));
    const value = toCamelCase(base);
    const reader = typeScriptParsingNames.getReaderName(base);
    const writer = typeScriptParsingNames.getWriterName({ base, kind: "pattern" });
    const written = fields.map((field) => `\${${value}.${field}}`).join(separator);
    return [
      {
        name: reader,
        getLines: () => [
          `/** Reads ${getWithArticle(base)} written as "${pattern}". */`,
          `export function ${reader}(text: string): ${type} {`,
          `const [${fields.join(", ")}] = getRequiredItems(text.split("${separator}").map(Number), 0, ${String(fields.length)});`,
          `return { ${fields.join(", ")} };`,
          "}",
        ],
      },
      {
        name: writer,
        getLines: () => [
          `/** Writes ${getWithArticle(base)} as "${pattern}". */`,
          `export function ${writer}(${value}: ${type}): string {`,
          `return \`${written}\`;`,
          "}",
        ],
      },
    ];
  }
}
