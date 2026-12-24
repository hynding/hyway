import type { HywayGame } from "../HywayGame.js";

const NOT_A_WORD = /[^a-z0-9]+/g;

/** Where a game's scenarios are kept, from the repository's root: a folder named after its title. */
export function getFeaturesFolder(game: HywayGame): string {
  return `features/games/${game.file.title.toLowerCase().replace(NOT_A_WORD, "-")}`;
}
