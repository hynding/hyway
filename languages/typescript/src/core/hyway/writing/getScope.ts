import { getFound } from "./getFound.js";
import type { HywayGame } from "./HywayGame.js";
import type { HywayScope } from "./HywayScope.js";
import { itemKinds } from "./itemKinds.js";

/**
 * The scope for writing the game's item called `phrase`. Throws a RangeError when the item
 * is missing, or when it is not one that gives a state or a value: all that a writer of
 * items can write.
 */
export function getScope(game: HywayGame, phrase: string): HywayScope {
  const item = getFound(game.items.get(phrase), `an item called "${phrase}"`);
  if (!itemKinds.isWritten(item.kind)) throw new RangeError(`hyway cannot write "${phrase}" yet`);
  const { state, options, items, names } = game;
  return { item, state, options, items, names, locals: new Map() };
}
