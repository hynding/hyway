import { getParsedHyway } from "../getParsedHyway.js";
import type { HywayLanguage } from "../HywayLanguage.js";
import type { HywaySources } from "../HywaySources.js";
import { getFound } from "./getFound.js";
import type { HywayGame } from "./HywayGame.js";

const STATE = "$";
const OPTIONS = "*";

/**
 * The game the sources hold, as `language` writes it. Throws a RangeError when the game's
 * state or its options are missing.
 */
export function getGame(sources: HywaySources, language: HywayLanguage): HywayGame {
  const file = getParsedHyway(sources.game);
  const topics = sources.topics.map(getParsedHyway);
  const files = [file, ...topics, ...sources.wrappings.map(getParsedHyway)];
  return {
    language,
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
    names: file.names[language] ?? {},
    features: file.features[language] ?? {},
  };
}
