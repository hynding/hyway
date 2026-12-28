import type { HywayField } from "../../HywayField.js";
import { getFound } from "../getFound.js";
import type { HywayGame } from "../HywayGame.js";
import { typeNames } from "../typeNames.js";

const CHOICE = "|";

/** Whether a host can hand the value over: a number, maybe nothing, a yes or no, or a list of words. */
const isTaken = (game: HywayGame, type: string): boolean => {
  if (type === typeNames.yesOrNo || typeNames.isNumber(typeNames.getPresent(type))) return true;
  return typeNames.isList(type) && game.items.get(typeNames.getItem(type))?.kind === CHOICE;
};

/**
 * One option a host sets, by its name. Throws a RangeError when the game has no such option,
 * and for a type a flat API cannot take yet.
 */
export function getEngineOption(game: HywayGame, name: string): HywayField {
  const option = getFound(
    game.options.fields.find((field) => field.name === name),
    `the option "${name}"`,
  );
  if (!isTaken(game, option.type)) {
    throw new RangeError(
      `hyway cannot take the option "${name}", a ${option.type}, through an engine yet`,
    );
  }
  return option;
}
