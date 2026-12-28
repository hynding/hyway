import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";
import { startGame } from "../app.ts";
import { loadRustEngine } from "../rust-engine.ts";
import { settingsFromQuery } from "../settings.ts";
import { createCanvasRenderer } from "./render.ts";

startGame(
  await loadRustEngine(),
  createCanvasRenderer(getRequiredElement("board", HTMLCanvasElement)),
  settingsFromQuery(location.search),
);
