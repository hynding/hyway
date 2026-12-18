import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";
import { startGame } from "../app.ts";
import { loadRustEngine } from "../rust-engine.ts";
import { createCanvasRenderer } from "./render.ts";

startGame(
  await loadRustEngine(),
  createCanvasRenderer(getRequiredElement("field", HTMLCanvasElement)),
);
