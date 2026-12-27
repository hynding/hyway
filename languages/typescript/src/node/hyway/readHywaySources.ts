import { existsSync, readFileSync } from "fs";
import { join } from "path";
import type { HywaySources } from "../../core/hyway/HywaySources.js";
import { getHywayFileNames } from "./getHywayFileNames.js";
import { readHywayMaps } from "./readHywayMaps.js";

const GAME_FILE = "game.hyway";
const WRAPPINGS = "languages/hyway";

/**
 * The hyway files the game in `folder` (`games/snake`) is written from: its `game.hyway`, the
 * topics beside it, and every wrapping and language map of the project at `root`. Throws a
 * RangeError when the game has no `game.hyway` or a language has no map.
 */
export function readHywaySources(root: string, folder: string): HywaySources {
  const read = (...names: string[]): string => readFileSync(join(root, ...names), "utf8");
  const gameFile = `${folder}/hyway/${GAME_FILE}`;
  if (!existsSync(join(root, gameFile))) throw new RangeError(`no ${gameFile}`);
  return {
    maps: readHywayMaps(root),
    game: read(gameFile),
    topics: getHywayFileNames(join(root, folder, "hyway"))
      .filter((name) => name !== GAME_FILE)
      .map((name) => read(folder, "hyway", name)),
    wrappings: getHywayFileNames(join(root, WRAPPINGS)).map((name) => read(WRAPPINGS, name)),
  };
}
