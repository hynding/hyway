import type { HywayGame } from "../HywayGame.js";
import { getFolderName } from "./getFolderName.js";

/** Where a game's scenarios are kept, from the repository's root: a folder named after its title. */
export function getFeaturesFolder(game: HywayGame): string {
  return `features/games/${getFolderName(game.file.title)}`;
}
