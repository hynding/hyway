import { startGame } from "../app.ts";
import { createTypeScriptEngine } from "../engine-typescript.ts";
import { settingsFromQuery } from "../settings.ts";
import { createCanvasRenderer } from "./render.ts";

const initial = settingsFromQuery(location.search);
startGame(
  createTypeScriptEngine(initial.settings.options),
  createCanvasRenderer(document.getElementById("board") as HTMLCanvasElement),
  initial,
);
