import { getScope } from "./getScope.js";
import type { HywayGame } from "./HywayGame.js";
import { RustWriter } from "./RustWriter.js";
import { TypeScriptWriter } from "./TypeScriptWriter.js";

/** The code of the game's item called `phrase`, in the language the game is written in. */
export function getItemCode(game: HywayGame, phrase: string): string {
  const scope = getScope(game, phrase);
  return game.language === "rust"
    ? new RustWriter(scope).writeItem()
    : new TypeScriptWriter(scope).writeItem();
}
