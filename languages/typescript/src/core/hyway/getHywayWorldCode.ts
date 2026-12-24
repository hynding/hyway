import type { HywayLanguage } from "./HywayLanguage.js";
import type { HywaySources } from "./HywaySources.js";
import { getGame } from "./writing/getGame.js";
import { getRustWorldCode } from "./writing/steps/getRustWorldCode.js";
import { getTypeScriptWorldCode } from "./writing/steps/getTypeScriptWorldCode.js";

/**
 * A game's world in `language`: the scenario state its step definitions share. It holds the
 * options, the game, the events the last transition provided and each name a step keeps
 * with `let`. The code is not laid out.
 */
export function getHywayWorldCode(sources: HywaySources, language: HywayLanguage): string {
  const game = getGame(sources, language);
  return language === "rust" ? getRustWorldCode(game) : getTypeScriptWorldCode(game);
}
