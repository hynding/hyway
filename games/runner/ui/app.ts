import { getFixedSteps } from "hyway/core";
import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";
import { bindDirectionInput } from "hyway/web/input/bindDirectionInput";
import { bindPageLeave } from "hyway/web/input/bindPageLeave";
import { TICKS_PER_SECOND } from "../typescript/src/index.ts";
import type { Action, ObstacleKind } from "../typescript/src/index.ts";
import { ICONS, assetUrl } from "./assets.ts";
import type { Engine, Snapshot } from "./engine.ts";
import { renderGuide } from "./guide.ts";
import type { SceneRenderer } from "./renderer.ts";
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

const element = (id: string) => getRequiredElement(id, HTMLElement);
const image = (id: string) => getRequiredElement(id, HTMLImageElement);

/** Shows score, level, the pause button's icon and, when one applies, the overlay. */
function updateHud(snapshot: Snapshot): void {
  element("score").textContent = String(snapshot.score);
  element("level").textContent = String(snapshot.level + 1);
  image("pause-icon").src = assetUrl(snapshot.status === "paused" ? ICONS.play : ICONS.pause);
  const info = overlayFor(snapshot);
  element("overlay").hidden = info === null;
  if (info === null) return;
  element("overlay-guide").hidden = snapshot.status !== "ready";
  image("overlay-icon").src = assetUrl(info.icon);
  element("overlay-text").textContent =
    snapshot.deathCause === null
      ? info.text
      : `${info.text}: ${DEATH_MESSAGES[snapshot.deathCause].toLowerCase()}`;
  element("overlay-hint").textContent = info.hint;
}

/**
 * Directions act, Space or P pauses, Enter restarts after a loss; the buttons pause and restart.
 * Leaving the page pauses a game that is being played; coming back leaves it paused.
 */
function bindControls(engine: Engine): void {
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
  bindPageLeave(window, () => {
    if (engine.snapshot().status === "playing") engine.togglePause();
  });
  element("pause").addEventListener("click", () => {
    engine.togglePause();
  });
  element("restart").addEventListener("click", restart);
}

/** Wires input, the fixed-step loop, HUD and overlay to an engine and renderer. Both UIs and both engines use this. */
export function startGame(engine: Engine, renderer: SceneRenderer): void {
  image("restart-icon").src = assetUrl(ICONS.restart);
  renderGuide(element("overlay-guide"));
  bindControls(engine);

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
