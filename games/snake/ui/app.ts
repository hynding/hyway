import { bindDirectionInput } from "hyway/web/input/bindDirectionInput";
import { ASSETS, assetUrl } from "./assets.ts";
import type { BoardRenderer, Engine } from "./engine.ts";

const OVERLAYS = {
  ready: { icon: ASSETS.play, text: "Press an arrow key to start" },
  paused: { icon: ASSETS.pause, text: "Paused" },
  won: { icon: ASSETS.trophy, text: "You win!" },
  lost: { icon: ASSETS.skull, text: "Game over" },
} as const;

/** Wires input, game loop, HUD and overlay to an engine and renderer. Both UIs and both engines use this. */
export function startGame(engine: Engine, renderer: BoardRenderer): void {
  const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const overlay = $("overlay");
  const overlayIcon = $<HTMLImageElement>("overlay-icon");
  const pauseIcon = $<HTMLImageElement>("pause-icon");
  $<HTMLImageElement>("restart-icon").src = assetUrl(ASSETS.restart);

  let timer = 0;

  const draw = () => {
    const snapshot = engine.snapshot();
    renderer.render(snapshot);
    $("score").textContent = String(snapshot.score);
    pauseIcon.src = assetUrl(snapshot.status === "paused" ? ASSETS.play : ASSETS.pause);
    const info = snapshot.status === "playing" ? null : OVERLAYS[snapshot.status];
    overlay.hidden = !info;
    if (info) {
      overlayIcon.src = assetUrl(info.icon);
      $("overlay-text").textContent = info.text;
    }
    return snapshot;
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

  const act = (action: () => void) => {
    action();
    draw();
    schedule();
  };

  bindDirectionInput(window, (direction) => {
    act(() => void engine.setDirection(direction));
  });
  window.addEventListener("keydown", (e) => {
    if (e.code === "Space") {
      e.preventDefault();
      act(() => {
        engine.togglePause();
      });
    }
  });
  $("pause").addEventListener("click", () => {
    act(() => {
      engine.togglePause();
    });
  });
  $("restart").addEventListener("click", () => {
    act(() => {
      engine.restart();
    });
  });
  draw();
}
