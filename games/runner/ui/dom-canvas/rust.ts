import { createCanvasBoard } from "hyway/web/boards/createCanvasBoard";
import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";
import { getAddressNumbers } from "hyway/web/pages/getAddressNumbers";
import { startGamePage } from "hyway/web/pages/startGamePage";
import { DEFAULT_OPTIONS } from "../../typescript/src/index.ts";
import init, { RunnerGame } from "../wasm/game_runner.js";
import { createRustEngine } from "../engine-rust.ts";
import { getPage } from "../page.ts";

await init();
const options = {
  ...DEFAULT_OPTIONS,
  ...getAddressNumbers(location.search, ["maxSpeed", "maxWaveSize"]),
};
const engine = createRustEngine(
  new RunnerGame(Date.now() >>> 0, options.maxSpeed, options.maxWaveSize),
);
const board = createCanvasBoard(getRequiredElement("board", HTMLCanvasElement));
startGamePage(getPage(engine), board);
