import { getParsedHyway } from "../getParsedHyway.js";
import type { HywayLanguage } from "../HywayLanguage.js";
import type { HywaySources } from "../HywaySources.js";
import { getFound } from "./getFound.js";
import type { HywayScope } from "./HywayScope.js";

const TRANSITION = "#";
const STATE = "$";
const OPTIONS = "*";

/**
 * The scope for writing the item called `phrase` in `language`. Throws a RangeError when the
 * item, the game's state or its options are missing, or when the item is not a transition
 * whose `add` and `set` sentences are unguarded: all that a writer can write so far.
 */
export function getScope(
  sources: HywaySources,
  phrase: string,
  language: HywayLanguage,
): HywayScope {
  const game = getParsedHyway(sources.game);
  const files = [game, getParsedHyway(sources.topic), ...sources.wrappings.map(getParsedHyway)];
  const items = new Map(files.flatMap((file) => file.items).map((item) => [item.phrase, item]));
  const item = getFound(items.get(phrase), `an item called "${phrase}"`);
  const isWritable =
    item.kind === TRANSITION &&
    item.sentences.every((sentence) => sentence.kind === "give" || sentence.guard === null);
  if (!isWritable) {
    throw new RangeError(`hyway cannot write "${phrase}" yet`);
  }
  return {
    item,
    state: getFound(
      game.items.find((candidate) => candidate.kind === STATE),
      "the game's state",
    ),
    options: getFound(
      game.items.find((candidate) => candidate.kind === OPTIONS),
      "the game's options",
    ),
    items,
    names: game.names[language] ?? {},
  };
}
