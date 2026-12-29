import { createElementBoard } from "hyway/web/boards/createElementBoard";
import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";
import { startGamePage } from "hyway/web/pages/startGamePage";
import { DEFAULT_OPTIONS } from "../../typescript/src/index.ts";
import init, { SnakeGame } from "../wasm/game_snake.js";
import { createRustEngine } from "../engine-rust.ts";
import { getPage } from "../page.ts";

await init();
const engine = createRustEngine(
  new SnakeGame(
    Date.now() >>> 0,
    DEFAULT_OPTIONS.width,
    DEFAULT_OPTIONS.height,
    DEFAULT_OPTIONS.wrap,
  ),
);
const board = createElementBoard(getRequiredElement("board", HTMLElement));
startGamePage(getPage(engine), board);
