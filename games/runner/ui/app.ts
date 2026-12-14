import { getFixedSteps } from "hyway/core";
import { bindDirectionInput } from "hyway/web/input/bindDirectionInput";
import { TICKS_PER_SECOND } from "../typescript/src/constants.ts";
import { ICONS, assetUrl } from "./assets.ts";
import type { Action, Engine, SceneRenderer, Snapshot } from "./engine.ts";

const TICK_MS = 1000 / TICKS_PER_SECOND;
/** Catch up at most this many ticks per frame; a longer stall (a background tab) is skipped, not replayed. */
const MAX_TICKS_PER_FRAME = 5;

/** Up jumps, down slides, right shoots, left kicks (arrow keys, WASD or swipes). */
const ACTION_BY_DIRECTION: Record<"up" | "down" | "left" | "right", Action> = {
  up: "jump",
  down: "slide",
  right: "shoot",
  left: "kick",
};

const OVERLAYS = {
  ready: { icon: ICONS.play, text: "Press an arrow key to run", hint: "↑ jump · ↓ slide · → shoot · ← kick" },
  paused: { icon: ICONS.pause, text: "Paused", hint: "Space to resume" },
  lost: { icon: ICONS.skull, text: "Game over", hint: "Enter to run again" },
} as const;

/** Wires input, the fixed-step loop, HUD and overlay to an engine and renderer. Both UIs and both engines use this. */
export function startGame(engine: Engine, renderer: SceneRenderer): void {
  const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const overlay = $("overlay");
  const pauseIcon = $<HTMLImageElement>("pause-icon");
  $<HTMLImageElement>("restart-icon").src = assetUrl(ICONS.restart);

  const updateHud = (snapshot: Snapshot) => {
    $("score").textContent = String(snapshot.score);
    $("level").textContent = String(snapshot.level + 1);
    pauseIcon.src = assetUrl(snapshot.status === "paused" ? ICONS.play : ICONS.pause);
    const info = snapshot.status === "playing" ? null : OVERLAYS[snapshot.status];
    overlay.hidden = !info;
    if (!info) return;
    $<HTMLImageElement>("overlay-icon").src = assetUrl(info.icon);
    $("overlay-text").textContent = info.text;
    $("overlay-hint").textContent = info.hint;
  };

  const restart = () => engine.restart();
  bindDirectionInput(window, (direction) => engine.act(ACTION_BY_DIRECTION[direction]));
  window.addEventListener("keydown", (e) => {
    if (e.code === "Space" || e.code === "KeyP") {
      e.preventDefault();
      engine.togglePause();
    } else if (e.code === "Enter" && engine.snapshot().status === "lost") {
      restart();
    }
  });
  $("pause").addEventListener("click", () => engine.togglePause());
  $("restart").addEventListener("click", restart);

  let carriedMs = 0;
  let last = performance.now();
  const frame = (now: number) => {
    const clock = getFixedSteps({ carriedMs, elapsedMs: now - last, stepMs: TICK_MS, maxSteps: MAX_TICKS_PER_FRAME });
    carriedMs = clock.carriedMs;
    last = now;
    for (let i = 0; i < clock.steps; i++) engine.tick();
    const snapshot = engine.snapshot();
    renderer.render(snapshot);
    updateHud(snapshot);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
