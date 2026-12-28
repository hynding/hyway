import type { HywayField } from "../../HywayField.js";
import type { HywayGame } from "../HywayGame.js";
import { typeNames } from "../typeNames.js";
import { getWrittenForm } from "./getWrittenForm.js";
import { typeScriptParsingNames } from "./typeScriptParsingNames.js";

const CHOICE = "|";

/**
 * How TypeScript reads an option from the text `value` a table holds it as. Throws a RangeError
 * for an option that is no number, maybe nothing, no yes or no, no choice and no list of a choice's words.
 */
export function getTypeScriptOptionRead(game: HywayGame, { name, type }: HywayField): string {
  if (typeNames.isNumber(type)) return "Number(value)";
  if (type === typeNames.yesOrNo) return 'value === "true"';
  if (typeNames.isOptional(type) && typeNames.isNumber(typeNames.getPresent(type))) {
    return 'value === "none" ? null : Number(value)';
  }
  if (game.items.get(typeNames.getItem(type))?.kind !== CHOICE) {
    throw new RangeError(`hyway cannot read the option "${name}" from a table yet`);
  }
  return typeScriptParsingNames.getRead(getWrittenForm(game, type), "value");
}
