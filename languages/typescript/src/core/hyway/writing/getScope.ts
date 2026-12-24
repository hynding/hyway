import { getFound } from "./getFound.js";
import type { HywayGame } from "./HywayGame.js";
import type { HywayScope } from "./HywayScope.js";

/** The kinds a writer writes: a transition, a function and a predicate. */
const WRITABLE_KINDS = "#%?";

/**
 * The scope for writing the game's item called `phrase`. Throws a RangeError when the item
 * is missing, or when it is not a transition, a function or a predicate: all that a writer
 * of items can write.
 */
export function getScope(game: HywayGame, phrase: string): HywayScope {
  const item = getFound(game.items.get(phrase), `an item called "${phrase}"`);
  if (!WRITABLE_KINDS.includes(item.kind)) {
    throw new RangeError(`hyway cannot write "${phrase}" yet`);
  }
  const { state, options, items, names } = game;
  return { item, state, options, items, names, locals: new Map() };
}
