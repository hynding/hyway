import { bindDirectionInput } from "hyway/web/input/bindDirectionInput";
import { ASSETS, assetUrl } from "./assets.ts";
import type { BoardRenderer, Engine } from "./engine.ts";

/** Wires input, HUD and overlay to an engine and renderer. Both UIs and both engines use this. */
export function startGame(engine: Engine, renderer: BoardRenderer): void {
  const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const overlay = $("overlay");
  const overlayIcon = $<HTMLImageElement>("overlay-icon");
  const keepPlaying = $("keep-playing");
  $<HTMLImageElement>("restart-icon").src = assetUrl(ASSETS.restart);

  const draw = () => {
    const snapshot = engine.snapshot();
    renderer.render(snapshot);
    $("score").textContent = String(snapshot.score);
    $("best").textContent = String(snapshot.best);
    overlay.hidden = snapshot.status === "playing";
    keepPlaying.hidden = snapshot.status !== "won";
    if (snapshot.status !== "playing") {
      overlayIcon.src = assetUrl(snapshot.status === "won" ? ASSETS.trophy : ASSETS.skull);
      $("overlay-text").textContent = snapshot.status === "won" ? "You win!" : "Game over";
    }
  };

  bindDirectionInput(window, (direction) => {
    if (engine.move(direction)) draw();
  });
  $("restart").addEventListener("click", () => {
    engine.restart();
    draw();
  });
  keepPlaying.addEventListener("click", () => {
    engine.keepPlaying();
    draw();
  });
  draw();
}
