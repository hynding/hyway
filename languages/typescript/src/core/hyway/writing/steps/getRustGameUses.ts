import { getUsedImports } from "../getUsedImports.js";
import type { HywayGame } from "../HywayGame.js";
import { getGameTypeNames } from "./getGameTypeNames.js";
import { getPublicConstantNames } from "./getPublicConstantNames.js";
import { getRustUseLine } from "./getRustUseLine.js";
import { isMentioned } from "./isMentioned.js";

const NOT_A_WORD = /[^a-z0-9]+/g;

/**
 * The `use` lines for what written test `code` names of the game and of the wrapped
 * exports: the game's types and constants from its crate (`game_<title>`), then each export
 * that is not a type from its own module.
 */
export function getRustGameUses(
  game: HywayGame,
  code: string,
  getTypeName: (phrase: string) => string,
): string[] {
  const crate = `game_${game.file.title.toLowerCase().replace(NOT_A_WORD, "_")}`;
  const exports = getUsedImports(game, code, getTypeName).filter((used) => !used.isType);
  const constants = getPublicConstantNames(game).filter((name) => isMentioned(code, name));
  return [
    ...getRustUseLine(crate, [...getGameTypeNames(game, code, getTypeName), ...constants]),
    ...[...new Set(exports.map((used) => used.module))].sort().flatMap((module) =>
      getRustUseLine(
        module,
        exports.filter((used) => used.module === module).map((used) => used.name),
      ),
    ),
  ];
}
