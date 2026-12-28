import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import type { HywayItem } from "../../HywayItem.js";
import type { HywayGame } from "../HywayGame.js";
import { getCarriedTypes } from "./getCarriedTypes.js";
import { getFlatRead } from "./getFlatRead.js";
import { getFlatShown } from "./getFlatShown.js";
import type { HywayEnginePlan } from "./HywayEnginePlan.js";

type GetTypeName = (phrase: string) => string;

const CHOICE = "|";

const NEXT_LINES = [
  "/** Gives a flat array's numbers one after another. */",
  "type Next = () => number;",
];
const VALUE_LINES = [
  "/** The value `read` makes of a flat array's numbers. */",
  "const getFlatValue = <Value>(flat: Float64Array, read: (next: Next) => Value): Value => {",
  "let index = 0;",
  "return read(() => {",
  "index += 1;",
  "return getRequiredItem(flat, index - 1);",
  "});",
  "};",
];

/** What reads a choice (its words in order) or a shape (its fields in order). */
const getTypeLines = (game: HywayGame, item: HywayItem, getTypeName: GetTypeName): string[] => {
  const type = getTypeName(item.phrase);
  if (item.kind === CHOICE) {
    const words = item.fields.map(({ name }) => `"${toCamelCase(name)}"`).join(", ");
    const name = `${item.phrase.toUpperCase().replaceAll(" ", "_")}_WORDS`;
    return [`const ${name}: readonly ${type}[] = [${words}];`];
  }
  const members = item.fields.map(
    (field) => `${toCamelCase(field.name)}: ${getFlatRead(game, field.type, getTypeName)}`,
  );
  return [`const get${type} = (next: Next): ${type} => ({ ${members.join(", ")} });`];
};

/**
 * What turns the flat arrays Rust gives back into the game's own values: a reader of each
 * choice and shape they carry, and of a whole array when a value the engine shows is one.
 * None when the engine has no such array.
 */
export function getFlatReaderBlocks(
  game: HywayGame,
  plan: HywayEnginePlan,
  getTypeName: GetTypeName,
): string[][] {
  const hasShown = getFlatShown(plan).length > 0;
  if (!hasShown && plan.reported === null) return [];
  return [
    NEXT_LINES,
    ...getCarriedTypes(game, plan).map((item) => getTypeLines(game, item, getTypeName)),
    ...(hasShown ? [VALUE_LINES] : []),
  ];
}
