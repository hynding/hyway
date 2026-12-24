import { toPascalCase } from "../../../patterns/naming-conventions/toPascalCase.js";
import type { HywayField } from "../../HywayField.js";
import type { HywayItem } from "../../HywayItem.js";
import type { HywayGame } from "../HywayGame.js";
import type { RustExpressions } from "../RustExpressions.js";
import { typeNames } from "../typeNames.js";
import { getCarriedTypes } from "./getCarriedTypes.js";

const LANGUAGE = "rust";
const CHOICE = "|";
/** What a value inside another (of a list, or where one may be nothing) is called. */
const EACH = "each";
/** The one number type a flat array of events is made of. */
const FLAT = "f64";
/** The number types `f64::from` does not take, by the narrower one each is checked into first. */
const NARROWED: Readonly<Record<string, string>> = {
  usize: "u32",
  u64: "u32",
  isize: "i32",
  i64: "i32",
};

const toSnakeCase = (phrase: string): string => phrase.replaceAll(" ", "_");

const getKey = (field: HywayField): string => field.keys[LANGUAGE] ?? toPascalCase(field.name);

/**
 * Writes the functions of a game's Rust bindings that lay the game's events out as one flat
 * array of numbers: each event is its place among the game's events, then what it carries.
 */
export class RustBindingEvents {
  private readonly game: HywayGame;
  private readonly expressions: RustExpressions;

  constructor(game: HywayGame, expressions: RustExpressions) {
    this.game = game;
    this.expressions = expressions;
  }

  /** One function per choice and shape the events carry, one for an event, one for them all. */
  getBlocks(events: HywayItem): string[][] {
    const name = this.expressions.getTypeName(events.phrase);
    return [
      ...getCarriedTypes(this.game, events).map((item) =>
        item.kind === CHOICE ? this.getPlaceLines(item) : this.getShapeLines(item),
      ),
      [
        `fn push_event(flat: &mut Vec<${FLAT}>, event: &${name}) {`,
        "match event {",
        ...events.fields.flatMap((event, place) => this.getArmLines(name, event, place)),
        "}",
        "}",
      ],
      [
        "/// Each event as its place among the game's events, then what it carries.",
        `fn flat_events(events: &[${name}]) -> Vec<${FLAT}> {`,
        "let mut flat = Vec::new();",
        "for event in events {",
        "push_event(&mut flat, event);",
        "}",
        "flat",
        "}",
      ],
    ];
  }

  /** The place of a choice's word among its words. */
  private getPlaceLines(choice: HywayItem): string[] {
    const name = this.expressions.getTypeName(choice.phrase);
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
    return [
      `fn push_${toSnakeCase(shape.phrase)}(flat: &mut Vec<${FLAT}>, ${EACH}: ${name}) {`,
      ...shape.fields.flatMap((field) =>
        this.getPushLines(field, field.type, `${EACH}.${toSnakeCase(field.name)}`),
      ),
      "}",
    ];
  }

  /** One arm of the match over a borrowed event, so that what it carries is borrowed too. */
  private getArmLines(name: string, event: HywayField, place: number): string[] {
    const names = event.fields.map((field) => toSnakeCase(field.name));
    const taken = names.length === 0 ? "" : ` { ${names.join(", ")} }`;
    return [
      `${name}::${getKey(event)}${taken} => {`,
      `flat.push(${place}.0);`,
      ...event.fields.flatMap((field) => {
        const path = toSnakeCase(field.name);
        const isOpened = typeNames.isList(field.type) || typeNames.isOptional(field.type);
        return this.getPushLines(field, field.type, isOpened ? path : `*${path}`);
      }),
      "}",
    ];
  }

  /**
   * The statements that push a value of `type`, part of `field`, which `path` reads. A list
   * and a value that may be nothing are borrowed where an event carries them.
   */
  private getPushLines(field: HywayField, type: string, path: string): string[] {
    if (typeNames.isOptional(type)) {
      const isBorrowed = !path.startsWith(`${EACH}.`);
      const present = this.getPushLines(
        field,
        typeNames.getPresent(type),
        isBorrowed ? `*${EACH}` : EACH,
      );
      return [
        `if let Some(${EACH}) = ${path} {`,
        "flat.push(1.0);",
        ...present,
        "} else {",
        "flat.push(0.0);",
        "}",
      ];
    }
    if (typeNames.isList(type)) {
      return [
        `flat.push(${this.getNumber(`${path}.len()`, "usize")});`,
        `for ${EACH} in ${path} {`,
        ...this.getPushLines(field, typeNames.getItem(type), `*${EACH}`),
        "}",
      ];
    }
    if (typeNames.isNumber(type)) {
      const kept = this.expressions.numbers.getKept(type, field.keys[LANGUAGE]);
      return [`flat.push(${this.getNumber(path, kept)});`];
    }
    if (type === typeNames.yesOrNo) return [`flat.push(f64::from(u8::from(${path})));`];
    const name = toSnakeCase(type);
    const isChoice = this.game.items.get(type)?.kind === CHOICE;
    return [isChoice ? `flat.push(${name}_place(${path}));` : `push_${name}(flat, ${path});`];
  }

  private getNumber(value: string, kept: string): string {
    if (kept === FLAT) return value;
    const narrowed = NARROWED[kept] ?? kept;
    return `${FLAT}::from(${this.expressions.numbers.getConverted(value, kept, narrowed)})`;
  }
}
