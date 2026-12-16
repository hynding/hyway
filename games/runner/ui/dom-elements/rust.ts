import { startGame } from "../app.ts";
import { loadRustEngine } from "../rust-engine.ts";
import { createElementRenderer } from "./render.ts";

startGame(
  await loadRustEngine(),
  createElementRenderer(document.getElementById("board") as HTMLElement),
);
