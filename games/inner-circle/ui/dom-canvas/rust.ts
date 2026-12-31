import { createCanvasBoard } from "hyway/web/boards/createCanvasBoard";
import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";
import { getAddressNumbers } from "hyway/web/pages/getAddressNumbers";
import { startGamePage } from "hyway/web/pages/startGamePage";
import { DEFAULT_OPTIONS } from "../../typescript/src/index.ts";
import init, { InnerCircleGame } from "../wasm/game_inner_circle.js";
import { createRustEngine } from "../engine-rust.ts";
import { getPage } from "../page.ts";

await init();
const options = {
  ...DEFAULT_OPTIONS,
  ...getAddressNumbers(location.search, ["startingBalls", "maxBalls"]),
};
const engine = createRustEngine(
  new InnerCircleGame(Date.now() >>> 0, options.startingBalls, options.maxBalls),
);
const board = createCanvasBoard(getRequiredElement("board", HTMLCanvasElement));
startGamePage(getPage(engine), board);
