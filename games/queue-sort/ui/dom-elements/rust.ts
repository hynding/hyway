import { createElementBoard } from "hyway/web/boards/createElementBoard";
import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";
import { startGamePage } from "hyway/web/pages/startGamePage";
import init, { QueueSortGame } from "../wasm/game_queue_sort.js";
import { createRustEngine } from "../engine-rust.ts";
import { createTypeScriptEngine } from "../engine-typescript.ts";
import { getPage } from "../page.ts";

await init();
const board = createElementBoard(getRequiredElement("board", HTMLElement));
startGamePage(
  getPage((options) => {
    // The TypeScript game says what is wrong with options that stop the Rust one for good.
    createTypeScriptEngine(options, Math.random);
    return createRustEngine(
      new QueueSortGame(Date.now() >>> 0, options.queueSize, options.kinds, options.emptyQueues),
    );
  }),
  board,
);
