import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";
import { bindDirectionInput } from "hyway/web/input/bindDirectionInput";
import { bindPageLeave } from "hyway/web/input/bindPageLeave";
import { ASSETS, assetUrl } from "./assets.ts";
import type { Engine, Snapshot } from "./engine.ts";
import type { BoardRenderer } from "./renderer.ts";

const OVERLAYS = {
  ready: { icon: ASSETS.play, text: "Press an arrow key to start" },
  paused: { icon: ASSETS.pause, text: "Paused" },
  won: { icon: ASSETS.trophy, text: "You win!" },
  lost: { icon: ASSETS.skull, text: "Game over" },
} as const;

const element = (id: string) => getRequiredElement(id, HTMLElement);
const image = (id: string) => getRequiredElement(id, HTMLImageElement);

/** Shows the score, the pause button's icon and, unless playing, the overlay for the status. */
function drawHud(snapshot: Snapshot): void {
  element("score").textContent = String(snapshot.score);
  image("pause-icon").src = assetUrl(snapshot.status === "paused" ? ASSETS.play : ASSETS.pause);
  const info = snapshot.status === "playing" ? null : OVERLAYS[snapshot.status];
  element("overlay").hidden = info === null;
  if (info === null) return;
  image("overlay-icon").src = assetUrl(info.icon);
  element("overlay-text").textContent = info.text;
}

/** Wires input, game loop, HUD and overlay to an engine and renderer. Both UIs and both engines use this. */
export function startGame(engine: Engine, renderer: BoardRenderer): void {
  image("restart-icon").src = assetUrl(ASSETS.restart);

  let timer = 0;

  const draw = () => {
    const snapshot = engine.snapshot();
    renderer.render(snapshot);
    drawHud(snapshot);
  };

  // The engine owns the speed curve; the UI just waits `intervalMs` between ticks.
  const schedule = () => {
    clearTimeout(timer);
    const { status, intervalMs } = engine.snapshot();
    if (status !== "playing") return;
    timer = window.setTimeout(() => {
      engine.tick();
      draw();
      schedule();
    }, intervalMs);
  };

  bindControls(engine, (action) => {
    action();
    draw();
    schedule();
  });
  draw();
}

/**
 * Arrow keys and swipes steer, Space and the pause button pause, the restart button restarts.
 * Leaving the page pauses a game that is being played; coming back leaves it paused.
 */
function bindControls(engine: Engine, act: (action: () => void) => void): void {
  const togglePause = () => {
    act(() => {
      engine.togglePause();
    });
  };
  bindDirectionInput(window, (direction) => {
    act(() => void engine.setDirection(direction));
  });
  window.addEventListener("keydown", (e) => {
    if (e.code !== "Space") return;
    e.preventDefault();
    togglePause();
  });
  bindPageLeave(window, () => {
    if (engine.snapshot().status === "playing") togglePause();
  });
  element("pause").addEventListener("click", togglePause);
  element("restart").addEventListener("click", () => {
    act(() => {
      engine.restart();
    });
  });
}
