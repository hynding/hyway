import { toPascalCase } from "../../../patterns/naming-conventions/toPascalCase.js";
import type { HywayField } from "../../HywayField.js";
import type { HywayItem } from "../../HywayItem.js";
import type { RustExpressions } from "../RustExpressions.js";
import type { RustFlatValues } from "./RustFlatValues.js";

const LANGUAGE = "rust";
/** The one number type a flat array of events is made of. */
const FLAT = "f64";
const PUSH = /^flat\.push\((.+)\);$/;

const toSnakeCase = (phrase: string): string => phrase.replaceAll(" ", "_");

const getKey = (field: HywayField): string => field.keys[LANGUAGE] ?? toPascalCase(field.name);

/** Lines that push one number each, as one that adds them all; any other lines as they are. */
const getJoinedPushes = (lines: readonly string[]): readonly string[] => {
  const pushed = lines.map((line) => PUSH.exec(line)?.[1]);
  const isJoined = lines.length > 1 && !pushed.includes(undefined);
  return isJoined ? [`flat.extend([${pushed.join(", ")}]);`] : lines;
};

/**
 * Writes the functions of a game's Rust bindings that lay the game's events out as one flat
 * array of numbers: each event is its place among the game's events, then what it carries.
 */
export class RustBindingEvents {
  private readonly expressions: RustExpressions;
  private readonly flat: RustFlatValues;

  constructor(expressions: RustExpressions, flat: RustFlatValues) {
    this.expressions = expressions;
    this.flat = flat;
  }

  /** One function for an event and one for them all. */
  getBlocks(events: HywayItem): string[][] {
    const name = this.expressions.getTypeName(events.phrase);
    return [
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

  /** One arm of the match over a borrowed event, so that what it carries is borrowed too. */
  private getArmLines(name: string, event: HywayField, place: number): string[] {
    const names = event.fields.map((field) => toSnakeCase(field.name));
    const taken = names.length === 0 ? "" : ` { ${names.join(", ")} }`;
    const pushed = event.fields.flatMap((field) =>
      this.flat.getPushLines({
        type: field.type,
        path: toSnakeCase(field.name),
        isBorrowed: true,
        kept: field.keys[LANGUAGE],
      }),
    );
    const head = `${name}::${getKey(event)}${taken} =>`;
    return [`${head} {`, ...getJoinedPushes([`flat.push(${place}.0);`, ...pushed]), "}"];
  }
}
