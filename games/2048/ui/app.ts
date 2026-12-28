import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";
import { bindDirectionInput } from "hyway/web/input/bindDirectionInput";
import { ASSETS, assetUrl } from "./assets.ts";
import type { Engine } from "./engine.ts";
import type { BoardRenderer } from "./renderer.ts";

const element = (id: string) => getRequiredElement(id, HTMLElement);
const image = (id: string) => getRequiredElement(id, HTMLImageElement);

/** Wires input, HUD and overlay to an engine and renderer. Both UIs and both engines use this. */
export function startGame(engine: Engine, renderer: BoardRenderer): void {
  const overlay = element("overlay");
  const overlayIcon = image("overlay-icon");
  const keepPlaying = element("keep-playing");
  image("restart-icon").src = assetUrl(ASSETS.restart);

  const draw = () => {
    const snapshot = engine.snapshot();
    renderer.render(snapshot);
    element("score").textContent = String(snapshot.score);
    element("best").textContent = String(snapshot.best);
    overlay.hidden = snapshot.status === "playing";
    keepPlaying.hidden = snapshot.status !== "won";
    if (snapshot.status !== "playing") {
      overlayIcon.src = assetUrl(snapshot.status === "won" ? ASSETS.trophy : ASSETS.skull);
      element("overlay-text").textContent = snapshot.status === "won" ? "You win!" : "Game over";
    }
  };

  bindDirectionInput(window, (direction) => {
    engine.move(direction);
    draw();
  });
  element("restart").addEventListener("click", () => {
    engine.restart();
    draw();
  });
  keepPlaying.addEventListener("click", () => {
    engine.continueGame();
    draw();
  });
  draw();
}
