import type { HywayGame } from "./HywayGame.js";

/** The kinds a writer writes as code of their own: a transition, a function and a predicate. */
const WRITTEN_KINDS = "#%?";

/**
 * The game's transitions, functions and predicates, each written by `writeItem` from its
 * phrase, in the order of the game's topics and of the items in each.
 */
export function getWrittenItems(game: HywayGame, writeItem: (phrase: string) => string): string[] {
  return game.topics
    .flatMap((topic) => topic.items)
    .filter((item) => WRITTEN_KINDS.includes(item.kind))
    .map((item) => writeItem(item.phrase));
}
