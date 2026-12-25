import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";
import { DEFAULT_OPTIONS } from "../../typescript/src/index.ts";
import { startGame } from "../app.ts";
import { createTypeScriptEngine } from "../engine-typescript.ts";
import { createCanvasRenderer } from "./render.ts";

startGame(
  createTypeScriptEngine(DEFAULT_OPTIONS, Math.random),
  createCanvasRenderer(getRequiredElement("board", HTMLCanvasElement)),
);
