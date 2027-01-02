import { toPascalCase } from "../../../patterns/naming-conventions/toPascalCase.js";
import type { HywayField } from "../../HywayField.js";
import type { HywayItem } from "../../HywayItem.js";
import type { HywayGame } from "../HywayGame.js";
import type { RustExpressions } from "../RustExpressions.js";
import { isMentioned } from "../steps/isMentioned.js";
import { rustNumberTypes } from "../rustNumberTypes.js";
import { typeNames } from "../typeNames.js";

const LANGUAGE = "rust";
const CHOICE = "|";
const SHAPE = "@";
/** What a value inside another (of a list, or where one may be nothing) is called. */
const EACH = "each";
/** The one number type a flat array is made of. */
const FLAT = "f64";
/** The function that pushes a list of shapes, each with the function handed to it. */
const PUSH_EACH = "push_each";
const PUSH_EACH_LINES = [
  "/// How many items there are, then each.",
  `fn ${PUSH_EACH}<T: Copy>(flat: &mut Vec<${FLAT}>, items: &[T], push: fn(&mut Vec<${FLAT}>, T)) {`,
  "flat.push(flat_usize(items.len()));",
  `for ${EACH} in items {`,
  `push(flat, *${EACH});`,
  "}",
  "}",
];
/** The number types `f64::from` does not take, by the narrower one each is checked into first. */
const NARROWED: Readonly<Record<string, string>> = {
  usize: "u32",
  u64: "u32",
  isize: "i32",
  i64: "i32",
};

/** A value to push: its type, the code that reads it, and whether that code is a borrow of it. */
interface FlatValue {
  readonly type: string;
  readonly path: string;
  readonly isBorrowed: boolean;
  /** The number type its numbers are kept in, where its field says so. */
  readonly kept?: string | undefined;
  /** Whether it is a list that Rust keeps in a deque, which is no slice. */
  readonly isDeque?: boolean;
}

const toSnakeCase = (phrase: string): string => phrase.replaceAll(" ", "_");

/** The function that turns a `kept` number into one of a flat array. */
const getNumberName = (kept: string): string => `flat_${kept}`;

/** Writes the Rust that lays values of any shape out as one flat array of numbers. */
export class RustFlatValues {
  private readonly game: HywayGame;
  private readonly expressions: RustExpressions;

  constructor(game: HywayGame, expressions: RustExpressions) {
    this.game = game;
    this.expressions = expressions;
  }

  /** The function that pushes a shape, or that gives the place of a choice's word. */
  getTypeLines(item: HywayItem): string[] {
    return item.kind === CHOICE ? this.getPlaceLines(item) : this.getShapeLines(item);
  }

  /** The place of a choice's word among its words. */
  private getPlaceLines(choice: HywayItem): string[] {
    const name = this.expressions.getTypeName(choice.phrase);
    const getKey = (word: HywayField): string => word.keys[LANGUAGE] ?? toPascalCase(word.name);
    return [
      `fn ${toSnakeCase(choice.phrase)}_place(${EACH}: ${name}) -> ${FLAT} {`,
      `match ${EACH} {`,
      ...choice.fields.map((word, place) => `${name}::${getKey(word)} => ${place}.0,`),
      "}",
      "}",
    ];
  }

  private getShapeLines(shape: HywayItem): string[] {
    const name = this.expressions.getTypeName(shape.phrase);
    const borrow = this.isCopied(shape.phrase) ? "" : "&";
    return [
      `fn push_${toSnakeCase(shape.phrase)}(flat: &mut Vec<${FLAT}>, ${EACH}: ${borrow}${name}) {`,
      ...shape.fields.flatMap((field) =>
        this.getPushLines({
          type: field.type,
          path: `${EACH}.${toSnakeCase(field.name)}`,
          isBorrowed: false,
          kept: field.keys[LANGUAGE],
        }),
      ),
      "}",
    ];
  }

  /** The statements that push a value, to the `&mut Vec` called `flat`. */
  getPushLines(value: FlatValue): string[] {
    const { type, path } = value;
    if (typeNames.isOptional(type)) return this.getOptionalLines(value);
    if (typeNames.isList(type)) return this.getListLines(value);
    const copied = value.isBorrowed ? `*${path}` : path;
    if (typeNames.isNumber(type)) {
      const kept = this.expressions.numbers.getKept(type, value.kept);
      return [`flat.push(${this.getNumber(copied, kept)});`];
    }
    if (type === typeNames.yesOrNo) return [`flat.push(f64::from(u8::from(${copied})));`];
    const name = toSnakeCase(type);
    if (this.game.items.get(type)?.kind === CHOICE) return [`flat.push(${name}_place(${copied}));`];
    return [`push_${name}(flat, ${this.isCopied(type) ? copied : this.getBorrowed(value)});`];
  }

  /** 1 and the value, or 0 for nothing. */
  private getOptionalLines(value: FlatValue): string[] {
    const present = typeNames.getPresent(value.type);
    const isTaken = !value.isBorrowed && this.isCopied(present);
    return [
      `if let Some(${EACH}) = ${isTaken ? value.path : this.getBorrowed(value)} {`,
      "flat.push(1.0);",
      ...this.getPushLines({ ...value, type: present, path: EACH, isBorrowed: !isTaken }),
      "} else {",
      "flat.push(0.0);",
      "}",
    ];
  }

  /** How many items there are, then each. */
  private getListLines(value: FlatValue): string[] {
    const type = typeNames.getItem(value.type);
    const isShape = this.game.items.get(type)?.kind === SHAPE;
    if (isShape && this.isCopied(type) && value.isDeque !== true) {
      return [`${PUSH_EACH}(flat, ${this.getBorrowed(value)}, push_${toSnakeCase(type)});`];
    }
    return [
      `flat.push(${this.getNumber(`${value.path}.len()`, "usize")});`,
      `for ${EACH} in ${this.getBorrowed(value)} {`,
      ...this.getPushLines({ ...value, type, path: EACH, isBorrowed: true, isDeque: false }),
      "}",
    ];
  }

  private getBorrowed({ path, isBorrowed }: FlatValue): string {
    return isBorrowed ? path : `&${path}`;
  }

  private isCopied(type: string): boolean {
    return this.expressions.ownership.isCopied(type);
  }

  private getNumber(value: string, kept: string): string {
    if (kept === FLAT) return value;
    return kept in NARROWED ? `${getNumberName(kept)}(${value})` : `${FLAT}::from(${value})`;
  }

  /**
   * What `code` calls by name: one function for each number type it turns into a flat array's
   * own, and the one that pushes a list of shapes.
   */
  getSharedBlocks(code: string): string[][] {
    const shared = isMentioned(code, PUSH_EACH) ? [PUSH_EACH_LINES] : [];
    const whole = [code, ...shared.flat()].join("\n");
    const numbers = Object.entries(NARROWED)
      .filter(([kept]) => isMentioned(whole, getNumberName(kept)))
      .map(([kept, narrowed]) => [
        `fn ${getNumberName(kept)}(${EACH}: ${kept}) -> ${FLAT} {`,
        `${FLAT}::from(${rustNumberTypes.getConverted(EACH, kept, narrowed)})`,
        "}",
      ]);
    return [...numbers, ...shared];
  }
}
