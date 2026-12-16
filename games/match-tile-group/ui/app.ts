import { advanced, isAnimating, queued, startedAnimation } from "./animator.ts";
import type { Animation } from "./animator.ts";
import { ICONS, assetUrl } from "./assets.ts";
import type { Engine, GridPoint, OverReason, Snapshot } from "./engine.ts";
import { bindKeyInput, bindPointerInput, stepped, tapped } from "./input.ts";
import type { Direction } from "./input.ts";
import { viewSize } from "./layout.ts";
import { buildScene } from "./scene.ts";
import type { SceneRenderer } from "./scene.ts";
import { bindSettingsForm } from "./settings-form.ts";
import { settingsQuery } from "./settings.ts";
import type { Settings } from "./settings.ts";
import { dealPhase, phasesFor } from "./timeline.ts";

const OVER_MESSAGES: Record<OverReason, string> = {
  outOfMoves: "Out of moves",
  noMatches: "No matches left",
};

function isOnBoard(point: GridPoint, snapshot: Snapshot): boolean {
  return point.x >= 0 && point.y >= 0 && point.x < snapshot.width && point.y < snapshot.height;
}

/** Wires input, the settings form, the animation loop, HUD and overlay to an engine and renderer. */
export function startGame(
  engine: Engine,
  renderer: SceneRenderer,
  initial: { settings: Settings; problem: string | null },
): void {
  const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const stage = $("stage");
  const overlay = $("overlay");
  $<HTMLImageElement>("restart-icon").src = assetUrl(ICONS.restart);

  let settings = initial.settings;
  let snapshot = engine.snapshot();
  let animation: Animation = startedAnimation(snapshot, dealPhase(snapshot), performance.now());
  let selected: GridPoint | null = null;
  let cursor: GridPoint | null = null;

  const fitStage = () => {
    const size = viewSize(snapshot.width, snapshot.height);
    stage.style.aspectRatio = `${size.columns} / ${size.rows}`;
    stage.style.setProperty("--stage-aspect", String(size.columns / size.rows));
  };

  const newGame = (next: Settings) => {
    settings = next;
    engine.restart(next.options);
    snapshot = engine.snapshot();
    animation = startedAnimation(snapshot, dealPhase(snapshot), performance.now());
    selected = null;
    cursor = null;
    fitStage();
  };

  const trySwap = (from: GridPoint, to: GridPoint) => {
    if (isAnimating(animation) || !isOnBoard(from, snapshot) || !isOnBoard(to, snapshot)) return;
    const events = engine.swap(from, to);
    snapshot = engine.snapshot();
    animation = queued(animation, phasesFor(events));
  };

  const tap = (cell: GridPoint) => {
    if (!isOnBoard(cell, snapshot)) {
      selected = null;
      return;
    }
    const result = tapped(selected, cell);
    selected = result.selected;
    if (result.swap) trySwap(...result.swap);
  };

  bindPointerInput(stage, () => viewSize(snapshot.width, snapshot.height), {
    tap: (cell) => {
      cursor = null;
      tap(cell);
    },
    swipe: (from, direction) => {
      selected = null;
      trySwap(from, stepped(from, direction));
    },
  });
  bindKeyInput(window, {
    move: (direction: Direction) => {
      const from = cursor ?? { x: 0, y: 0 };
      if (selected) {
        trySwap(selected, stepped(selected, direction));
        selected = null;
        return;
      }
      const next = stepped(from, direction);
      cursor = cursor && isOnBoard(next, snapshot) ? next : from;
    },
    press: () => {
      if (snapshot.status === "over" && !isAnimating(animation)) newGame(settings);
      else if (cursor) tap(cursor);
      else cursor = { x: 0, y: 0 };
    },
    cancel: () => {
      selected = null;
    },
  });
  $("restart").addEventListener("click", () => {
    newGame(settings);
  });
  $("overlay-button").addEventListener("click", () => {
    newGame(settings);
  });
  bindSettingsForm($<HTMLFormElement>("settings"), settings, initial.problem, (next) => {
    history.replaceState(null, "", settingsQuery(next, location.search));
    newGame(next);
  });

  const updateHud = () => {
    const busy = isAnimating(animation);
    $("score").textContent = String(busy ? animation.score : snapshot.score);
    $("moves").textContent = snapshot.movesLeft === null ? "∞" : String(snapshot.movesLeft);
    const isOver = snapshot.status === "over" && !busy;
    overlay.hidden = !isOver;
    if (!isOver || !snapshot.overReason) return;
    $("overlay-title").textContent = OVER_MESSAGES[snapshot.overReason];
    $("overlay-text").textContent = `Final score ${snapshot.score}`;
  };

  fitStage();
  const frame = (nowMs: number) => {
    animation = advanced(animation, nowMs);
    renderer.render(
      buildScene({
        snapshot,
        animation,
        nowMs,
        selected,
        cursor,
        showIncoming: settings.showIncoming,
      }),
    );
    updateHud();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
