import { getTitleName } from "../getTitleName.js";
import type { HywayGame } from "../HywayGame.js";

/** What the type that holds the scenario state of a game's steps is called: `SnakeWorld`. */
export function getWorldName(game: HywayGame): string {
  return `${getTitleName(game.file.title)}World`;
}
