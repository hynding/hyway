import { getFixedSteps } from "hyway/core";
import { bindDirectionInput } from "hyway/web/input/bindDirectionInput";
import { TICKS_PER_SECOND } from "../typescript/src/constants.ts";
import { ICONS, assetUrl } from "./assets.ts";
import type { Action, Engine, ObstacleKind, SceneRenderer, Snapshot } from "./engine.ts";
import { renderGuide } from "./guide.ts";
import { deathAnimationTicks } from "./scene.ts";

const MS_PER_SECOND = 1000;
const TICK_MS = MS_PER_SECOND / TICKS_PER_SECOND;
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
  ready: {
    icon: ICONS.play,
    text: "Press an arrow key to run",
    hint: "Arrow keys, WASD or swipes · Space pauses",
  },
  paused: { icon: ICONS.pause, text: "Paused", hint: "Space to resume" },
  lost: { icon: ICONS.skull, text: "Game over", hint: "Enter to run again" },
} as const;

const DEATH_MESSAGES: Record<ObstacleKind, string> = {
  hurdle: "Tripped over a hurdle",
  beam: "Ran into a beam",
  drone: "Zapped by a drone",
  brute: "Caught by a brute",
};

/** The game over screen waits this long after the death animation ends, so its last frame reads. */
const DEATH_SCREEN_HOLD_TICKS = 30;

/** Which overlay to show: none while playing or while the death animation is still running. */
function overlayFor(snapshot: Snapshot): (typeof OVERLAYS)[keyof typeof OVERLAYS] | null {
  if (snapshot.status === "playing") return null;
  if (
    snapshot.status === "lost" &&
    snapshot.deathTicks < deathAnimationTicks(snapshot) + DEATH_SCREEN_HOLD_TICKS
  ) {
    return null;
  }
  return OVERLAYS[snapshot.status];
}

/** Wires input, the fixed-step loop, HUD and overlay to an engine and renderer. Both UIs and both engines use this. */
export function startGame(engine: Engine, renderer: SceneRenderer): void {
  const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const overlay = $("overlay");
  const pauseIcon = $<HTMLImageElement>("pause-icon");
  const guide = $("overlay-guide");
  $<HTMLImageElement>("restart-icon").src = assetUrl(ICONS.restart);
  renderGuide(guide);

  const updateHud = (snapshot: Snapshot) => {
    $("score").textContent = String(snapshot.score);
    $("level").textContent = String(snapshot.level + 1);
    pauseIcon.src = assetUrl(snapshot.status === "paused" ? ICONS.play : ICONS.pause);
    const info = overlayFor(snapshot);
    overlay.hidden = !info;
    if (!info) return;
    guide.hidden = snapshot.status !== "ready";
    $<HTMLImageElement>("overlay-icon").src = assetUrl(info.icon);
    $("overlay-text").textContent = snapshot.deathCause
      ? `${info.text}: ${DEATH_MESSAGES[snapshot.deathCause].toLowerCase()}`
      : info.text;
    $("overlay-hint").textContent = info.hint;
  };

  const restart = () => {
    engine.restart();
  };
  bindDirectionInput(window, (direction) => {
    engine.act(ACTION_BY_DIRECTION[direction]);
  });
  window.addEventListener("keydown", (e) => {
    if (e.code === "Space" || e.code === "KeyP") {
      e.preventDefault();
      engine.togglePause();
    } else if (e.code === "Enter" && engine.snapshot().status === "lost") {
      restart();
    }
  });
  $("pause").addEventListener("click", () => {
    engine.togglePause();
  });
  $("restart").addEventListener("click", restart);

  let carriedMs = 0;
  let last = performance.now();
  const frame = (now: number) => {
    const clock = getFixedSteps({
      carriedMs,
      elapsedMs: now - last,
      stepMs: TICK_MS,
      maxSteps: MAX_TICKS_PER_FRAME,
    });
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
