import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";
import { bindDirectionInput } from "hyway/web/input/bindDirectionInput";
import { ASSETS, assetUrl } from "./assets.ts";
import type { Engine, Snapshot } from "./engine.ts";
import type { BoardRenderer } from "./renderer.ts";

const element = (id: string) => getRequiredElement(id, HTMLElement);
const image = (id: string) => getRequiredElement(id, HTMLImageElement);

function resultText(snapshot: Snapshot): string {
  const slides = `${snapshot.moves} slide${snapshot.moves === 1 ? "" : "s"}`;
  if (snapshot.par === null) return `Solved in ${slides}`;
  if (snapshot.moves <= snapshot.par) return `Solved in ${slides}, right on par!`;
  return `Solved in ${slides}. Par is ${snapshot.par}.`;
}

function drawHud(snapshot: Snapshot): void {
  element("moves").textContent = String(snapshot.moves);
  element("par").textContent = snapshot.par === null ? "–" : String(snapshot.par);
  element("gems-left").textContent = String(snapshot.gems.length);
  element("overlay").hidden = snapshot.status !== "won";
  if (snapshot.status === "won") element("overlay-text").textContent = resultText(snapshot);
}

/** Wires input, HUD and overlay to an engine and renderer. Both UIs and both engines use this. */
export function startGame(engine: Engine, renderer: BoardRenderer): void {
  const hintText = element("hint-text");
  image("restart-icon").src = assetUrl(ASSETS.restart);
  image("new-level-icon").src = assetUrl(ASSETS.newLevel);
  image("hint-icon").src = assetUrl(ASSETS.hint);
  image("overlay-icon").src = assetUrl(ASSETS.trophy);

  const draw = () => {
    const snapshot = engine.snapshot();
    renderer.render(snapshot);
    drawHud(snapshot);
  };
  const act = (action: () => void) => () => {
    action();
    hintText.textContent = "";
    draw();
  };

  const newLevel = act(() => {
    engine.newLevel();
  });
  bindDirectionInput(window, (direction) => {
    const { moves } = engine.snapshot();
    engine.slide(direction);
    // A blocked slide costs no move: the hint stays and nothing is drawn again.
    if (engine.snapshot().moves !== moves) act(() => undefined)();
  });
  element("restart").addEventListener(
    "click",
    act(() => {
      engine.restart();
    }),
  );
  element("new-level").addEventListener("click", newLevel);
  element("next-level").addEventListener("click", newLevel);
  element("hint").addEventListener("click", () => {
    const direction = engine.hint();
    hintText.textContent =
      direction === null ? "No solution from here: restart" : `Try ${direction}`;
  });
  draw();
}
