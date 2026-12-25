import { getUsedImports } from "../getUsedImports.js";
import type { HywayGame } from "../HywayGame.js";
import { isMentioned } from "./isMentioned.js";

/** The kinds of the types a game file defines: a choice, the options, the state, the events and a shape. */
const TYPE_KINDS = "|*$!@";

/**
 * The types of the game's own module that written `code` names, in the order of their
 * names: the types its game file defines and the wrapped types it hands on. `getTypeName`
 * gives the name the language's code calls a type by.
 */
export function getGameTypeNames(
  game: HywayGame,
  code: string,
  getTypeName: (phrase: string) => string,
): string[] {
  const defined = game.file.items
    .filter((item) => TYPE_KINDS.includes(item.kind))
    .map((item) => getTypeName(item.phrase));
  const handedOn = getUsedImports(game, code, getTypeName)
    .filter((used) => used.isType)
    .map((used) => used.local);
  return [...new Set([...defined, ...handedOn])].filter((name) => isMentioned(code, name)).sort();
}
