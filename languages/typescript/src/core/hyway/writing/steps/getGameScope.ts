import type { HywayGame } from "../HywayGame.js";
import type { HywayScope } from "../HywayScope.js";

/** The scope of the game as a whole, for naming its types and items where no item is being written. */
export function getGameScope(game: HywayGame): HywayScope {
  const { state, options, items, names, map, libraryTypes } = game;
  const locals = new Map<string, string>();
  return { item: state, state, options, items, names, map, libraryTypes, locals };
}
