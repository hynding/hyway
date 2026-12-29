import { createCanvasBoard } from "hyway/web/boards/createCanvasBoard";
import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";
import { startGamePage } from "hyway/web/pages/startGamePage";
import init, { IceSlideGame } from "../wasm/game_ice_slide.js";
import { createRustEngine } from "../engine-rust.ts";
import { getPage } from "../page.ts";

await init();
const engine = createRustEngine(new IceSlideGame(Date.now() >>> 0));
const board = createCanvasBoard(getRequiredElement("board", HTMLCanvasElement));
startGamePage(getPage(engine), board);
