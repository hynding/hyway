import type { HywayField } from "../../HywayField.js";
import type { HywayGame } from "../HywayGame.js";
import type { RustExpressions } from "../RustExpressions.js";
import { typeNames } from "../typeNames.js";
import { getWordReaderName } from "./getWordReaderName.js";

/** An option as the bindings take it: its `type`, and the lines that make the game's value of it. */
interface RustTakenOption {
  readonly type: string;
  readonly reading: readonly string[];
}

/** How Rust's bindings take one option of the game: as it is, or a list of words as texts. */
export function getRustTakenOption(
  game: HywayGame,
  expressions: RustExpressions,
  { name, type }: HywayField,
): RustTakenOption {
  if (type === typeNames.yesOrNo) return { type: "bool", reading: [] };
  if (typeNames.isList(type)) {
    const local = name.replaceAll(" ", "_");
    const reader = getWordReaderName(typeNames.getItem(type));
    const words = `${local}.into_iter().filter_map(|word| ${reader}(&word)).collect()`;
    return { type: "Vec<String>", reading: [`let ${local} = ${words};`] };
  }
  const number = expressions.numbers.getMember(game.options, name);
  return { type: typeNames.isOptional(type) ? `Option<${number}>` : number, reading: [] };
}
