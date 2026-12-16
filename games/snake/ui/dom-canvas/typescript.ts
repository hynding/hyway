import { startGame } from "../app.ts";
import { createTypeScriptEngine } from "../engine-typescript.ts";
import { createCanvasRenderer } from "./render.ts";

startGame(
  createTypeScriptEngine(),
  createCanvasRenderer(document.getElementById("board") as HTMLCanvasElement),
);
