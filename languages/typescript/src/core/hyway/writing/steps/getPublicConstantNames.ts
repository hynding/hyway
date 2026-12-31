import { getConstants } from "../getConstants.js";
import type { HywayGame } from "../HywayGame.js";

/** The constants a game hands to its callers, its steps among them, by the names it gives them. */
export function getPublicConstantNames(game: HywayGame): string[] {
  return getConstants(game)
    .filter((constant) => constant.isPublic)
    .map((constant) => constant.name);
}
