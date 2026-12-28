import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import type { HywayItem } from "../../HywayItem.js";
import type { HywayGame } from "../HywayGame.js";
import { getFlatRead } from "./getFlatRead.js";

/**
 * What turns the flat array Rust reports `events` in back into the events: each is its
 * place among the game's events, then what it carries, one number after another.
 */
export function getEventReaderBlocks(
  game: HywayGame,
  events: HywayItem,
  getTypeName: (phrase: string) => string,
): string[][] {
  const type = getTypeName(events.phrase);
  const readers = events.fields.map((event) => {
    const members = event.fields.map(
      (carried) =>
        `, ${toCamelCase(carried.name)}: ${getFlatRead(game, carried.type, getTypeName)}`,
    );
    const taken = members.length === 0 ? "" : "next";
    return `(${taken}) => ({ type: "${toCamelCase(event.name)}"${members.join("")} }),`;
  });
  return [
    [
      "/** Reads what each event carries, in the order the game lists its events. */",
      `const EVENT_READERS: readonly ((next: Next) => ${type})[] = [`,
      ...readers,
      "];",
    ],
    [
      "/** The events a flat array holds: each one's place in the list above, then what it carries. */",
      `const get${type}List = (flat: Float64Array): ${type}[] => {`,
      "let index = 0;",
      "const next: Next = () => {",
      "index += 1;",
      "return getRequiredItem(flat, index - 1);",
      "};",
      `const events: ${type}[] = [];`,
      "while (index < flat.length) events.push(getRequiredItem(EVENT_READERS, next())(next));",
      "return events;",
      "};",
    ],
  ];
}
