import { getFound } from "./getFound.js";
import type { HywayGame } from "./HywayGame.js";
import type { HywayScope } from "./HywayScope.js";
import { itemKinds } from "./itemKinds.js";
import { typeNames } from "./typeNames.js";

/**
 * The scope for writing the game's item called `phrase`. Throws a RangeError when the item
 * is missing, when it is not one that gives a state or a value, or when it takes a rule, which
 * only a wrapped export can so far: a writer of items can write no other.
 */
export function getScope(game: HywayGame, phrase: string): HywayScope {
  const item = getFound(game.items.get(phrase), `an item called "${phrase}"`);
  const isTakingRule = item.inputs.some(({ type }) => typeNames.isRule(type));
  if (!itemKinds.isWritten(item.kind) || isTakingRule) {
    throw new RangeError(`hyway cannot write "${phrase}" yet`);
  }
  const { state, options, items, names } = game;
  return { item, state, options, items, names, locals: new Map() };
}
