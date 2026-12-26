import type { HywayFile } from "../../HywayFile.js";
import type { HywayGame } from "../HywayGame.js";
import { getFeaturesFolder } from "./getFeaturesFolder.js";
import { getFolderName } from "./getFolderName.js";

/**
 * Where a topic's scenarios are kept, from the repository's root: the game's features folder
 * and a file named after the topic's title without the game's (`Ice slide new game` is
 * `features/games/ice-slide/new-game.feature`).
 */
export function getFeaturePath(game: HywayGame, topic: HywayFile): string {
  const prefix = `${game.file.title} `;
  const name = topic.title.startsWith(prefix) ? topic.title.slice(prefix.length) : topic.title;
  return `${getFeaturesFolder(game)}/${getFolderName(name)}.feature`;
}
