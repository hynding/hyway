import type { HywayItem } from "../HywayItem.js";
import type { HywayGame } from "./HywayGame.js";
import type { HywayImport } from "./HywayImport.js";

type GetTypeName = (phrase: string) => string;

/** The kinds a wrapping presents as a type: a type and a choice. */
const TYPE_KINDS = "@|";

const isNamedIn = (code: string, name: string): boolean =>
  name !== "" && new RegExp(String.raw`\b${name}\b`).test(code);

/** An export the code calls by its own name and uses as a value. */
const getValueImport = (name: string, module: string): HywayImport => ({
  name,
  module,
  local: name,
  isType: false,
  writtenAs: null,
});

/**
 * What one wrapping gives a file to import: for a type, the type under the name the game
 * calls it by; for anything else, its export. Either way, also the export that tells two
 * of its values alike, which is taken from the same module, and what its call names beside it.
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
    getValueImport(equalBy, module),
    ...wrapped.alsoImported.map((also) => getValueImport(also.name, also.module)),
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
