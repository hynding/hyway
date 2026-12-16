import { startGame } from "../app.ts";
import { loadRustEngine } from "../rust-engine.ts";
import { createCanvasRenderer } from "./render.ts";

startGame(
  await loadRustEngine(),
  createCanvasRenderer(document.getElementById("board") as HTMLCanvasElement),
);
