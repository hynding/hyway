import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";
import { startGame } from "../app.ts";
import { createTypeScriptEngine } from "../engine-typescript.ts";
import { createCanvasRenderer } from "./render.ts";

startGame(
  createTypeScriptEngine(),
  createCanvasRenderer(getRequiredElement("field", HTMLCanvasElement)),
);
