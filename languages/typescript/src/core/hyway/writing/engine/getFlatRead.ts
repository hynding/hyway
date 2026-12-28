import type { HywayGame } from "../HywayGame.js";
import { typeNames } from "../typeNames.js";

const CHOICE = "|";
const NEXT = "next()";

/**
 * TypeScript that reads a value of the type from the numbers of a flat array that come next.
 * A shape is read by its own function, a choice from the list of its words.
 */
export function getFlatRead(
  game: HywayGame,
  type: string,
  getTypeName: (phrase: string) => string,
): string {
  if (typeNames.isOptional(type)) {
    const present = getFlatRead(game, typeNames.getPresent(type), getTypeName);
    return `${NEXT} === 0 ? null : ${present}`;
  }
  if (typeNames.isList(type)) {
    const item = getFlatRead(game, typeNames.getItem(type), getTypeName);
    return `Array.from({ length: ${NEXT} }, () => ${item})`;
  }
  if (typeNames.isNumber(type)) return NEXT;
  if (type === typeNames.yesOrNo) return `${NEXT} === 1`;
  if (game.items.get(type)?.kind === CHOICE) {
    return `getRequiredItem(${type.toUpperCase().replaceAll(" ", "_")}_WORDS, ${NEXT})`;
  }
  return `get${getTypeName(type)}(next)`;
}
