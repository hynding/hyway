import { startGame } from "../app.ts";
import { createTypeScriptEngine } from "../engine-typescript.ts";
import { settingsFromQuery } from "../settings.ts";
import { createElementsRenderer } from "./render.ts";

const initial = settingsFromQuery(location.search);
startGame(
  createTypeScriptEngine(initial.settings.options),
  createElementsRenderer(document.getElementById("board") as HTMLElement),
  initial,
);
