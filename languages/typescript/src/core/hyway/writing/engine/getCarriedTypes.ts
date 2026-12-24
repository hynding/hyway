import type { HywayField } from "../../HywayField.js";
import type { HywayItem } from "../../HywayItem.js";
import type { HywayGame } from "../HywayGame.js";
import { typeNames } from "../typeNames.js";

const CHOICE = "|";
const SHAPE = "@";

/** The choices and shapes a value of the type is made of, inner ones first; null when no flat array carries it. */
const findParts = (game: HywayGame, type: string): HywayItem[] | null => {
  if (typeNames.isNumber(type) || type === typeNames.yesOrNo) return [];
  if (typeNames.isOptional(type)) return findParts(game, typeNames.getPresent(type));
  const item = game.items.get(type);
  if (item?.kind === CHOICE) return [item];
  if (item?.kind !== SHAPE || item.fields.length === 0) return null;
  const parts = item.fields.map((field) => findParts(game, field.type));
  return parts.includes(null) ? null : [...parts.flatMap((part) => part ?? []), item];
};

const getParts = (game: HywayGame, event: HywayField, carried: HywayField): HywayItem[] => {
  const parts = findParts(
    game,
    // A list that may be nothing is not taken apart here, so it is refused below.
    typeNames.isOptional(carried.type) ? carried.type : typeNames.getItem(carried.type),
  );
  if (parts !== null) return parts;
  throw new RangeError(
    `hyway cannot report "${event.name}" with "${carried.name}", a ${carried.type}, through an engine yet`,
  );
};

/**
 * The choices and shapes a flat array of the game's `events` carries, each once and after
 * the ones it is made of. Throws a RangeError for a value it cannot carry yet: a list that
 * may be nothing or that is part of a shape, and any type but a number, a yes or no, a
 * choice and a shape of these.
 */
export function getCarriedTypes(game: HywayGame, events: HywayItem): HywayItem[] {
  return [
    ...new Set(
      events.fields.flatMap((event) =>
        event.fields.flatMap((carried) => getParts(game, event, carried)),
      ),
    ),
  ];
}
