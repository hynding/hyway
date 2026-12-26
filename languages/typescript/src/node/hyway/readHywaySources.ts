import { existsSync, readdirSync, readFileSync } from "fs";
import { join } from "path";
import type { HywaySources } from "../../core/hyway/HywaySources.js";

const EXTENSION = ".hyway";
const GAME_FILE = "game.hyway";
const WRAPPINGS = "languages/hyway";

/** The hyway files under `folder`, at any depth, in the order of their paths. */
const getHywayFiles = (folder: string): string[] =>
  existsSync(folder)
    ? readdirSync(folder, { recursive: true, encoding: "utf8" })
        .filter((name) => name.endsWith(EXTENSION))
        .sort()
    : [];

/**
 * The hyway files the game in `folder` (`games/snake`) is written from: its `game.hyway`, the
 * topics beside it and every wrapping of the project at `root`. Throws a RangeError when the
 * game has no `game.hyway`.
 */
export function readHywaySources(root: string, folder: string): HywaySources {
  const read = (...names: string[]): string => readFileSync(join(root, ...names), "utf8");
  const gameFile = `${folder}/hyway/${GAME_FILE}`;
  if (!existsSync(join(root, gameFile))) throw new RangeError(`no ${gameFile}`);
  return {
    game: read(gameFile),
    topics: getHywayFiles(join(root, folder, "hyway"))
      .filter((name) => name !== GAME_FILE)
      .map((name) => read(folder, "hyway", name)),
    wrappings: getHywayFiles(join(root, WRAPPINGS)).map((name) => read(WRAPPINGS, name)),
  };
}
