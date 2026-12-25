import { getOrderedTopics } from "./getOrderedTopics.js";
import type { HywayGame } from "./HywayGame.js";
import { itemKinds } from "./itemKinds.js";

/**
 * The game's items that are code of their own, each written by `writeItem` from its phrase,
 * in the order the layout gives the game's topics and of the items in each.
 */
export function getWrittenItems(game: HywayGame, writeItem: (phrase: string) => string): string[] {
  return getOrderedTopics(game)
    .flatMap((topic) => topic.items)
    .filter((item) => itemKinds.isWritten(item.kind))
    .map((item) => writeItem(item.phrase));
}
