import { createCanvasBoard } from "hyway/web/boards/createCanvasBoard";
import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";
import { startGamePage } from "hyway/web/pages/startGamePage";
import init, { ShepherdGame } from "../wasm/game_shepherd.js";
import { createRustEngine } from "../engine-rust.ts";
import { getPage } from "../page.ts";

await init();
const engine = createRustEngine(new ShepherdGame(Date.now() >>> 0));
const board = createCanvasBoard(getRequiredElement("board", HTMLCanvasElement));
startGamePage(getPage(engine), board);
