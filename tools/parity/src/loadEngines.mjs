import { readFile } from "node:fs/promises";
import { ENGINE_PLAYERS } from "./ENGINE_PLAYERS.mjs";
import { GAMES_URL } from "./GAMES_URL.mjs";
import { getSplitMixRandom } from "./getSplitMixRandom.mjs";

/**
 * What starts a game on both of its engines, given options and a seed: they draw the same random
 * numbers. Rejects when the game's WebAssembly has not been built.
 */
export const loadEngines = async (game) => {
  const { rustClass, getRustInputs } = ENGINE_PLAYERS[game];
  const from = (path) => new URL(`${game}/${path}`, GAMES_URL);
  const wasm = `ui/wasm/game_${game.replaceAll("-", "_")}`;
  const [logic, typescript, rust, compiled] = await Promise.all([
    import(from("typescript/src/index.ts").href),
    import(from("ui/engine-typescript.ts").href),
    import(from("ui/engine-rust.ts").href),
    import(from(`${wasm}.js`).href),
  ]);
  compiled.initSync({ module: await readFile(from(`${wasm}_bg.wasm`)) });
  return (chosen, seed) => {
    const options = { ...logic.DEFAULT_OPTIONS, ...chosen };
    return [
      typescript.createTypeScriptEngine(options, getSplitMixRandom(seed)),
      rust.createRustEngine(new compiled[rustClass](seed, ...getRustInputs(options))),
    ];
  };
};
