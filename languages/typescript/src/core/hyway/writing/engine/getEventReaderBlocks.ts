import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import type { HywayItem } from "../../HywayItem.js";
import type { HywayGame } from "../HywayGame.js";
import { typeNames } from "../typeNames.js";
import { getCarriedTypes } from "./getCarriedTypes.js";

type GetTypeName = (phrase: string) => string;

const CHOICE = "|";
const NEXT = "next()";

const getWordsName = (phrase: string): string =>
  `${phrase.toUpperCase().replaceAll(" ", "_")}_WORDS`;

/** A value of the type, read from the numbers that come next. */
const getRead = (game: HywayGame, type: string, getTypeName: GetTypeName): string => {
  if (typeNames.isOptional(type)) {
    const present = getRead(game, typeNames.getPresent(type), getTypeName);
    return `${NEXT} === 0 ? null : ${present}`;
  }
  if (typeNames.isList(type)) {
    const item = getRead(game, typeNames.getItem(type), getTypeName);
    return `Array.from({ length: ${NEXT} }, () => ${item})`;
  }
  if (typeNames.isNumber(type)) return NEXT;
  if (type === typeNames.yesOrNo) return `${NEXT} === 1`;
  if (game.items.get(type)?.kind === CHOICE) {
    return `getRequiredItem(${getWordsName(type)}, ${NEXT})`;
  }
  return `get${getTypeName(type)}(next)`;
};

/** What reads a choice (its words in order) or a shape (its fields in order). */
const getTypeLines = (game: HywayGame, item: HywayItem, getTypeName: GetTypeName): string[] => {
  const type = getTypeName(item.phrase);
  if (item.kind === CHOICE) {
    const words = item.fields.map(({ name }) => `"${toCamelCase(name)}"`).join(", ");
    return [`const ${getWordsName(item.phrase)}: readonly ${type}[] = [${words}];`];
  }
  const members = item.fields.map(
    (field) => `${toCamelCase(field.name)}: ${getRead(game, field.type, getTypeName)}`,
  );
  return [`const get${type} = (next: Next): ${type} => ({ ${members.join(", ")} });`];
};

/**
 * What turns the flat array Rust reports `events` in back into the events: each is its
 * place among the game's events, then what it carries, one number after another.
 */
export function getEventReaderBlocks(
  game: HywayGame,
  events: HywayItem,
  getTypeName: GetTypeName,
): string[][] {
  const type = getTypeName(events.phrase);
  const readers = events.fields.map((event) => {
    const members = event.fields.map(
      (carried) => `, ${toCamelCase(carried.name)}: ${getRead(game, carried.type, getTypeName)}`,
    );
    const taken = members.length === 0 ? "" : "next";
    return `(${taken}) => ({ type: "${toCamelCase(event.name)}"${members.join("")} }),`;
  });
  return [
    ["/** Gives a flat array's numbers one after another. */", "type Next = () => number;"],
    ...getCarriedTypes(game, events).map((item) => getTypeLines(game, item, getTypeName)),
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
      `while (index < flat.length) events.push(getRequiredItem(EVENT_READERS, ${NEXT})(next));`,
      "return events;",
      "};",
    ],
  ];
}
