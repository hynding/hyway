import { startGame } from "../app.ts";
import { loadRustEngine } from "../rust-engine.ts";
import { settingsFromQuery } from "../settings.ts";
import { createCanvasRenderer } from "./render.ts";

const initial = settingsFromQuery(location.search);
startGame(
  await loadRustEngine(initial.settings),
  createCanvasRenderer(document.getElementById("board") as HTMLCanvasElement),
  initial,
);
