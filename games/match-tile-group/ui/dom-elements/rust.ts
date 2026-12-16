import { startGame } from "../app.ts";
import { loadRustEngine } from "../rust-engine.ts";
import { settingsFromQuery } from "../settings.ts";
import { createElementsRenderer } from "./render.ts";

const initial = settingsFromQuery(location.search);
startGame(
  await loadRustEngine(initial.settings),
  createElementsRenderer(document.getElementById("board") as HTMLElement),
  initial,
);
