import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";
import { startGame } from "../app.ts";
import { createTypeScriptEngine } from "../engine-typescript.ts";
import { createCanvasRenderer } from "./render.ts";

startGame(
  (options) => createTypeScriptEngine(options, Math.random),
  createCanvasRenderer(getRequiredElement("board", HTMLCanvasElement)),
);
