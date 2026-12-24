import { getParsedHyway } from "../getParsedHyway.js";
import type { HywayLanguage } from "../HywayLanguage.js";
import type { HywaySources } from "../HywaySources.js";
import { getFound } from "./getFound.js";
import type { HywayScope } from "./HywayScope.js";

/** The kinds a writer writes: a transition, a function and a predicate. */
const WRITABLE_KINDS = "#%?";
const STATE = "$";
const OPTIONS = "*";

/**
 * The scope for writing the item called `phrase` in `language`. Throws a RangeError when the
 * item, the game's state or its options are missing, or when the item is not a transition,
 * a function or a predicate: all that a writer can write so far.
 */
export function getScope(
  sources: HywaySources,
  phrase: string,
  language: HywayLanguage,
): HywayScope {
  const game = getParsedHyway(sources.game);
  const files = [game, ...[...sources.topics, ...sources.wrappings].map(getParsedHyway)];
  const items = new Map(files.flatMap((file) => file.items).map((item) => [item.phrase, item]));
  const item = getFound(items.get(phrase), `an item called "${phrase}"`);
  if (!WRITABLE_KINDS.includes(item.kind)) {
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
    locals: new Map(),
  };
}
