import { toPascalCase } from "../../../patterns/naming-conventions/toPascalCase.js";
import type { HywayField } from "../../HywayField.js";
import type { HywayItem } from "../../HywayItem.js";
import type { HywayGame } from "../HywayGame.js";
import type { RustExpressions } from "../RustExpressions.js";
import { typeNames } from "../typeNames.js";
import { getPatternParts } from "./getPatternParts.js";
import { getRustShapeTable } from "./getRustShapeTable.js";
import { getWithArticle } from "./getWithArticle.js";
import { getWrittenPatterns } from "./getWrittenPatterns.js";
import { getWrittenWord } from "./getWrittenWord.js";
import type { HywayParsingEntry } from "./HywayParsingEntry.js";
import { isNamedShape } from "./isNamedShape.js";
import { rustParsingNames } from "./rustParsingNames.js";

const CHOICE = "|";
const EVENTS = "!";
const LANGUAGE = "rust";
const NUMBERS = [typeNames.number, typeNames.integer, typeNames.count];

/** A refusal is a panic, whose message is a text of its own when it holds a value. */
const REFUSAL_LINES = [
  "/// Gives the message that making something is refused with.",
  `pub fn ${rustParsingNames.refusal}<Made>(make: impl FnOnce() -> Made) -> String {`,
  "let Err(refusal) = catch_unwind(AssertUnwindSafe(make)) else {",
  'panic!("nothing was refused");',
  "};",
  "refusal",
  ".downcast_ref::<String>()",
  ".cloned()",
  ".or_else(|| refusal.downcast_ref::<&str>().map(ToString::to_string))",
  '.expect("a refusal has a message")',
  "}",
];

const COUNT_TABLE = rustParsingNames.getTableReaderName(typeNames.count);
const COUNT_TABLE_LINES = [
  '/// Reads the step\'s table of numbers, row by row; "." is 0.',
  `pub fn ${COUNT_TABLE}(step: &Step) -> Vec<Vec<usize>> {`,
  'let table = step.table.as_ref().expect("the step has a table");',
  "let read = |text: &String| match text.as_str() {",
  '"." => 0,',
  'digits => digits.parse().expect("a number or a dot"),',
  "};",
  "table.rows.iter().map(|row| row.iter().map(read).collect()).collect()",
  "}",
];

const COUNT_ROWS_LINES = [
  '/// Reads rows of numbers: "/" stands between rows, "," between the numbers of one and "." is 0.',
  `pub fn ${rustParsingNames.rows}(text: &str) -> Vec<Vec<usize>> {`,
  "if text.is_empty() {",
  "return Vec::new();",
  "}",
  "let read = |cell: &str| match cell {",
  '"." => 0,',
  'digits => digits.parse().expect("a number or a dot"),',
  "};",
  "text.split('/').map(|row| row.split(',').map(read).collect()).collect()",
  "}",
];

/** The letters that fit in a line of rustfmt.toml's 100 behind an arm's two indents. */
const MOST_ARM_LETTERS = 92;

const toSnakeCase = (phrase: string): string => phrase.replaceAll(" ", "_");
const getVariant = (word: HywayField): string => word.keys[LANGUAGE] ?? toPascalCase(word.name);

/** How an option's value is read from the text a table holds it as. */
const getOptionValue = (field: HywayField): string => {
  if (typeNames.isNumber(field.type)) return `value.parse().expect("${field.name}")`;
  if (field.type === typeNames.yesOrNo) return 'value == "true"';
  throw new RangeError(`hyway cannot read the option "${field.name}" from a table yet`);
};

/**
 * Writes what a game's Rust parsing module may hold: a reader of the options table, a
 * reader and a writer for each choice, a writer for the events, and a reader and a writer
 * for each type a step says how to write.
 */
export class RustParsing {
  private readonly game: HywayGame;
  private readonly expressions: RustExpressions;

  constructor(game: HywayGame, expressions: RustExpressions) {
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
      { name: rustParsingNames.rows, getLines: () => COUNT_ROWS_LINES },
      ...NUMBERS.flatMap((base) => this.getNumber(base)),
      ...items
        .filter(isNamedShape)
        .map((item) =>
          getRustShapeTable(this.game, item, this.expressions.getTypeName(item.phrase)),
        ),
      { name: rustParsingNames.refusal, getLines: () => REFUSAL_LINES },
    ];
  }

  /** The reader and the writer of a number, whatever spaces a scenario leaves around it. */
  private getNumber(base: string): HywayParsingEntry[] {
    const type = this.expressions.getTypeName(base);
    const reader = rustParsingNames.getReaderName(base);
    const writer = rustParsingNames.getWriterName({ base, kind: "number" });
    return [
      {
        name: reader,
        getLines: () => [
          `/// Reads ${getWithArticle(base)}.`,
          `pub fn ${reader}(text: &str) -> ${type} {`,
          `text.trim().parse().expect("${getWithArticle(base)}")`,
          "}",
        ],
      },
      {
        name: writer,
        getLines: () => [
          `/// Writes ${getWithArticle(base)}.`,
          `pub fn ${writer}(${base}: ${type}) -> String {`,
          `${base}.to_string()`,
          "}",
        ],
      },
    ];
  }

  private getOptions(): HywayParsingEntry {
    const { options } = this.game;
    const type = this.expressions.getTypeName(options.phrase);
    const getArms = (): string[] =>
      options.fields.map((field) => {
        const set = `options.${toSnakeCase(field.name)} = ${getOptionValue(field)}`;
        const arm = `"${field.name}" => ${set},`;
        // An arm too long for its line becomes a block, whose statement Clippy wants ended.
        return arm.length <= MOST_ARM_LETTERS ? arm : `"${field.name}" => { ${set}; }`;
      });
    return {
      name: rustParsingNames.options,
      getLines: () => [
        "/// Reads a two-column table of option names and values; the rest keep their defaults.",
        `pub fn ${rustParsingNames.options}(step: &Step) -> ${type} {`,
        `let mut options = ${type}::default();`,
        'for row in &step.table.as_ref().expect("the step has a table").rows {',
        "read_option(&mut options, &row[0], &row[1]);",
        "}",
        "options",
        "}",
        "",
        `fn read_option(options: &mut ${type}, name: &str, value: &str) {`,
        "match name {",
        ...getArms(),
        'other => panic!("unknown option {other:?}"),',
        "}",
        "}",
      ],
    };
  }

  private getChoice(item: HywayItem): HywayParsingEntry[] {
    const type = this.expressions.getTypeName(item.phrase);
    const reader = rustParsingNames.getReaderName(item.phrase);
    const table = rustParsingNames.getTableReaderName(item.phrase);
    return [
      {
        name: reader,
        getLines: () => [
          `/// Reads ${getWithArticle(item.phrase)} as a scenario writes it.`,
          `pub fn ${reader}(text: &str) -> ${type} {`,
          "match text {",
          ...item.fields.map(
            (word) => `"${getWrittenWord(word)}" => ${type}::${getVariant(word)},`,
          ),
          `other => panic!("unknown ${item.phrase} {other:?}"),`,
          "}",
          "}",
        ],
      },
      this.getNamed(item, (word) => getVariant(word)),
      {
        name: table,
        getLines: () => [
          `/// Reads the step's table, row by row, as a scenario writes each ${item.phrase}.`,
          `pub fn ${table}(step: &Step) -> Vec<Vec<${type}>> {`,
          'let table = step.table.as_ref().expect("the step has a table");',
          `table.rows.iter().map(|row| row.iter().map(|text| ${reader}(text)).collect()).collect()`,
          "}",
        ],
      },
    ];
  }

  /** The writer of a choice's words, each written the way `getPattern` matches it. */
  private getNamed(item: HywayItem, getPattern: (word: HywayField) => string): HywayParsingEntry {
    const type = this.expressions.getTypeName(item.phrase);
    const value = toSnakeCase(item.phrase);
    const writer = rustParsingNames.getWriterName({ base: item.phrase, kind: "choice" });
    return {
      name: writer,
      getLines: () => [
        `/// Writes ${getWithArticle(item.phrase)} as a scenario writes it.`,
        `pub fn ${writer}(${value}: ${type}) -> &'static str {`,
        `match ${value} {`,
        ...item.fields.map((word) => `${type}::${getPattern(word)} => "${getWrittenWord(word)}",`),
        "}",
        "}",
      ],
    };
  }

  /** An event is written by its kind, whatever it carries. */
  private getEvents(item: HywayItem): HywayParsingEntry {
    return this.getNamed(item, (event) =>
      event.fields.length === 0 ? getVariant(event) : `${getVariant(event)} { .. }`,
    );
  }

  /** The reader and the writer of a patterned type; a pattern that cannot be read fails when written. */
  private getPatterned(base: string, pattern: string): HywayParsingEntry[] {
    const names = [
      rustParsingNames.getReaderName(base),
      rustParsingNames.getWriterName({ base, kind: "pattern" }),
    ];
    return names.map((name, index) => ({
      name,
      getLines: () => this.getPatternedNow(base, pattern)[index]?.getLines() ?? [],
    }));
  }

  private getPatternedNow(base: string, pattern: string): HywayParsingEntry[] {
    const type = this.expressions.getTypeName(base);
    const { names, separator } = getPatternParts(pattern);
    const fields = names.map(toSnakeCase);
    const value = toSnakeCase(base);
    const reader = rustParsingNames.getReaderName(base);
    const writer = rustParsingNames.getWriterName({ base, kind: "pattern" });
    return [
      {
        name: reader,
        getLines: () => [
          `/// Reads ${getWithArticle(base)} written as "${pattern}".`,
          `pub fn ${reader}(text: &str) -> ${type} {`,
          `let mut parts = text.split(${rustParsingNames.getSplitter(separator)});`,
          `${type} {`,
          ...fields.map(
            (field) => `${field}: parts.next().expect("${field}").parse().expect("${field}"),`,
          ),
          "}",
          "}",
        ],
      },
      {
        name: writer,
        getLines: () => [
          `/// Writes ${getWithArticle(base)} as "${pattern}".`,
          `pub fn ${writer}(${value}: ${type}) -> String {`,
          `format!("${fields.map(() => "{}").join(separator)}", ${fields.map((field) => `${value}.${field}`).join(", ")})`,
          "}",
        ],
      },
    ];
  }
}
