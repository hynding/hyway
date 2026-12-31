import { createCanvasBoard } from "hyway/web/boards/createCanvasBoard";
import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";
import { getAddressNumbers } from "hyway/web/pages/getAddressNumbers";
import { startGamePage } from "hyway/web/pages/startGamePage";
import { DEFAULT_OPTIONS } from "../../typescript/src/index.ts";
import { createTypeScriptEngine } from "../engine-typescript.ts";
import { getPage } from "../page.ts";

const options = {
  ...DEFAULT_OPTIONS,
  ...getAddressNumbers(location.search, ["startingBalls", "maxBalls"]),
};
const engine = createTypeScriptEngine(options, Math.random);
const board = createCanvasBoard(getRequiredElement("board", HTMLCanvasElement));
startGamePage(getPage(engine), board);
