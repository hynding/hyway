import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";
import { startGame } from "../app.ts";
import { loadRustEngine } from "../rust-engine.ts";
import { settingsFromQuery } from "../settings.ts";
import { createElementsRenderer } from "./render.ts";

startGame(
  await loadRustEngine(),
  createElementsRenderer(getRequiredElement("board", HTMLElement)),
  settingsFromQuery(location.search),
);
