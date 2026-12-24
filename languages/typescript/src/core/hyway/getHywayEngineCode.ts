import type { HywayLanguage } from "./HywayLanguage.js";
import type { HywaySources } from "./HywaySources.js";
import { getRustEngineCode } from "./writing/engine/getRustEngineCode.js";
import { getTypeScriptEngineCode } from "./writing/engine/getTypeScriptEngineCode.js";
import { getGame } from "./writing/getGame.js";

/**
 * The engine a renderer drives, over a game as `language` writes it, from the game file's
 * `## Engine`: a snapshot of what it shows and a method for each thing it does. Either one
 * is TypeScript: over the TypeScript game it calls the game's own functions and keeps the
 * latest state; over the Rust game it calls the class the WebAssembly bindings give
 * (`getHywayBindingsCode`) and turns its flat values back into the game's own. The code is
 * not laid out: Prettier does that. Throws a RangeError when the game has no engine, for a
 * value a flat API cannot carry yet and for an input an engine has no way to give.
 */
export function getHywayEngineCode(sources: HywaySources, language: HywayLanguage): string {
  const game = getGame(sources, "typescript");
  return language === "rust"
    ? getRustEngineCode(game, getGame(sources, "rust"))
    : getTypeScriptEngineCode(game);
}
