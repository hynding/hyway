import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";
import { startGame } from "../app.ts";
import { createTypeScriptEngine } from "../engine-typescript.ts";
import { settingsFromQuery } from "../settings.ts";
import { createElementsRenderer } from "./render.ts";

startGame(
  (options) => createTypeScriptEngine(options, Math.random),
  createElementsRenderer(getRequiredElement("board", HTMLElement)),
  settingsFromQuery(location.search),
);
