import type { HywayItem } from "../HywayItem.js";
import type { HywayGame } from "./HywayGame.js";
import type { HywayImport } from "./HywayImport.js";

type GetTypeName = (phrase: string) => string;

/** The kinds a wrapping presents as a type: a type and a choice. */
const TYPE_KINDS = "@|";

const isNamedIn = (code: string, name: string): boolean =>
  name !== "" && new RegExp(String.raw`\b${name}\b`).test(code);

/**
 * What one wrapping gives a file to import: for a type, the type under the name the game
 * calls it by; for anything else, its export. Either way, also the export that tells two
 * of its values alike, which is taken from the same module.
 */
const getOffered = (game: HywayGame, item: HywayItem, getTypeName: GetTypeName): HywayImport[] => {
  const wrapped = item.wraps[game.language];
  if (wrapped === undefined) return [];
  const { name, module, writtenAs } = wrapped;
  const equalBy = wrapped.equalBy ?? "";
  const isType = TYPE_KINDS.includes(item.kind);
  // A type written in other words where it is used (`&mut impl Rng`) keeps its own name.
  const isRenamed = isType && (name === "" || writtenAs === null);
  const local = isRenamed ? getTypeName(item.phrase) : name;
  return [
    { name, module, local, isType, writtenAs },
    { name: equalBy, module, local: equalBy, isType: false, writtenAs: null },
  ];
};

/**
 * The wrapped exports the written `code` of a game names, in the order of their names:
 * each wrapping's export or type, and the export that tells two values of a type alike.
 * `getTypeName` gives the name the language's code calls a type by.
 */
export function getUsedImports(
  game: HywayGame,
  code: string,
  getTypeName: GetTypeName,
): HywayImport[] {
  return [...game.items.values()]
    .flatMap((item) => getOffered(game, item, getTypeName))
    .filter((offered) => isNamedIn(code, offered.local))
    .sort((left, right) => (left.name < right.name ? -1 : 1));
}
