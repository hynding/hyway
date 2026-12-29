import { createCanvasBoard } from "hyway/web/boards/createCanvasBoard";
import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";
import { startGamePage } from "hyway/web/pages/startGamePage";
import { createTypeScriptEngine } from "../engine-typescript.ts";
import { getPage } from "../page.ts";

const board = createCanvasBoard(getRequiredElement("board", HTMLCanvasElement));
startGamePage(
  getPage((options) => createTypeScriptEngine(options, Math.random)),
  board,
);
