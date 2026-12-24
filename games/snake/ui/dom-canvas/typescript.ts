import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";
import { DEFAULT_OPTIONS } from "../../typescript/src/index.ts";
import { startGame } from "../app.ts";
import { BOARD_HEIGHT, BOARD_WIDTH } from "../constants.ts";
import { createTypeScriptEngine } from "../engine-typescript.ts";
import { createCanvasRenderer } from "./render.ts";

const options = { ...DEFAULT_OPTIONS, width: BOARD_WIDTH, height: BOARD_HEIGHT };
startGame(
  createTypeScriptEngine(options, Math.random),
  createCanvasRenderer(getRequiredElement("board", HTMLCanvasElement)),
);
