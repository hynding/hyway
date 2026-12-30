import { createCanvasBoard } from "hyway/web/boards/createCanvasBoard";
import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";
import { startGamePage } from "hyway/web/pages/startGamePage";
import init, { MatchTileGroupGame } from "../wasm/game_match_tile_group.js";
import { createRustEngine } from "../engine-rust.ts";
import { createTypeScriptEngine } from "../engine-typescript.ts";
import { getPage } from "../page.ts";

await init();
const board = createCanvasBoard(getRequiredElement("board", HTMLCanvasElement));
startGamePage(
  getPage((options) => {
    // The TypeScript game says what is wrong with options that stop the Rust one for good.
    createTypeScriptEngine(options, Math.random);
    return createRustEngine(
      new MatchTileGroupGame(
        Date.now() >>> 0,
        options.width,
        options.height,
        options.matchSize,
        options.tileKinds,
        options.sides,
        options.moveLimit ?? undefined,
        options.boxMatches,
        options.explodingBoxes,
        options.blastRadius,
      ),
    );
  }),
  board,
);
