import type { HywaySources } from "./HywaySources.js";
import { getRustBindingsCode } from "./writing/engine/getRustBindingsCode.js";
import { getGame } from "./writing/getGame.js";

/**
 * A game's Rust bindings for WebAssembly, from the game file's `## Engine`: a class that
 * holds a game, its options and its random, made from a seed and the options the engine
 * names, with a method for each value the engine shows and each thing it does. Values
 * cross as numbers, words and flat arrays of numbers. The code is not laid out: rustfmt
 * does that. Throws a RangeError for whatever `getHywayEngineCode` throws one for.
 */
export function getHywayBindingsCode(sources: HywaySources): string {
  return getRustBindingsCode(getGame(sources, "rust"));
}
