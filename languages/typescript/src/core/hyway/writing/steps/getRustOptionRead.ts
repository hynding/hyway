import type { HywayField } from "../../HywayField.js";
import type { HywayGame } from "../HywayGame.js";
import { typeNames } from "../typeNames.js";
import { getWrittenForm } from "./getWrittenForm.js";
import { rustParsingNames } from "./rustParsingNames.js";

const CHOICE = "|";

/**
 * How Rust reads an option from the text `value` a table holds it as. Throws a RangeError for
 * an option that is no number, maybe nothing, no yes or no, no choice and no list of a choice's words.
 */
export function getRustOptionRead(game: HywayGame, { name, type }: HywayField): string {
  if (typeNames.isNumber(type)) return `value.parse().expect("${name}")`;
  if (type === typeNames.yesOrNo) return 'value == "true"';
  if (typeNames.isOptional(type) && typeNames.isNumber(typeNames.getPresent(type))) {
    return `(value != "none").then(|| value.parse().expect("${name}"))`;
  }
  if (game.items.get(typeNames.getItem(type))?.kind !== CHOICE) {
    throw new RangeError(`hyway cannot read the option "${name}" from a table yet`);
  }
  const { base, isList, separator } = getWrittenForm(game, type);
  const reader = rustParsingNames.getReaderName(base);
  if (!isList) return `${reader}(value)`;
  return `value.split(${rustParsingNames.getSplitter(separator)}).map(${reader}).collect()`;
}
