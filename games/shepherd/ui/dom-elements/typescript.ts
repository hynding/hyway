import { createElementBoard } from "hyway/web/boards/createElementBoard";
import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";
import { startGamePage } from "hyway/web/pages/startGamePage";
import { DEFAULT_OPTIONS } from "../../typescript/src/index.ts";
import { createTypeScriptEngine } from "../engine-typescript.ts";
import { getPage } from "../page.ts";

const engine = createTypeScriptEngine(DEFAULT_OPTIONS, Math.random);
const board = createElementBoard(getRequiredElement("board", HTMLElement));
startGamePage(getPage(engine), board);
