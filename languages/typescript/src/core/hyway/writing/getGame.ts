import { getParsedHyway } from "../getParsedHyway.js";
import type { HywayLanguage } from "../HywayLanguage.js";
import type { HywaySources } from "../HywaySources.js";
import { getHywayMap } from "../maps/getHywayMap.js";
import { getFound } from "./getFound.js";
import type { HywayGame } from "./HywayGame.js";

const STATE = "$";
const OPTIONS = "*";

/**
 * The game the sources hold, as `language` writes it. Throws a RangeError when the game's
 * state or its options are missing, or its language's map is not one hyway can use.
 */
export function getGame(sources: HywaySources, language: HywayLanguage): HywayGame {
  const file = getParsedHyway(sources.game);
  const topics = sources.topics.map(getParsedHyway);
  // What a page file defines is the page's own: the game knows nothing of it.
  const own = topics.filter(({ page }) => page === null);
  const files = [file, ...own, ...sources.wrappings.map(getParsedHyway)];
  const map = getHywayMap(sources.maps[language], language);
  return {
    language,
    map: { ...map, types: { ...map.types, ...file.types[language] } },
    libraryTypes: map.types,
    file,
    topics,
    items: new Map(files.flatMap(({ items }) => items).map((item) => [item.phrase, item])),
    state: getFound(
      file.items.find((candidate) => candidate.kind === STATE),
      "the game's state",
    ),
    options: getFound(
      file.items.find((candidate) => candidate.kind === OPTIONS),
      "the game's options",
    ),
    names: { ...map.reserved, ...file.names[language] },
    features: file.features[language] ?? {},
  };
}
