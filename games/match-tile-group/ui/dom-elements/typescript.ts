import { createElementBoard } from "hyway/web/boards/createElementBoard";
import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";
import { startGamePage } from "hyway/web/pages/startGamePage";
import { createTypeScriptEngine } from "../engine-typescript.ts";
import { getPage } from "../page.ts";

const board = createElementBoard(getRequiredElement("board", HTMLElement));
startGamePage(
  getPage((options) => createTypeScriptEngine(options, Math.random)),
  board,
);
