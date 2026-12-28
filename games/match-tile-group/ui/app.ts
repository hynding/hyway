import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";
import type { GridPoint, Options, OverReason } from "../typescript/src/index.ts";
import { advanced, isAnimating, queued, startedAnimation } from "./animator.ts";
import type { Animation } from "./animator.ts";
import { ICONS, assetUrl } from "./assets.ts";
import type { Engine, Snapshot } from "./engine.ts";
import { bindKeyInput, bindPointerInput, stepped, tapped } from "./input.ts";
import type { Direction } from "./input.ts";
import { viewSize } from "./layout.ts";
import { buildScene } from "./scene.ts";
import type { SceneRenderer } from "./scene-types.ts";
import { bindSettingsForm } from "./settings-form.ts";
import { settingsQuery } from "./settings.ts";
import type { LoadedSettings, Settings } from "./settings.ts";
import { dealPhase, phasesFor } from "./timeline.ts";

const OVER_MESSAGES: Record<OverReason, string> = {
  movesSpent: "Out of moves",
  stuck: "No matches left",
};

/** Starts a game with the given options; both languages' engines offer one. */
export type CreateEngine = (options: Options) => Engine;

const ORIGIN: GridPoint = { x: 0, y: 0 };

const element = (id: string) => getRequiredElement(id, HTMLElement);

/** Everything the page tracks between frames: the game, its animation and the player's cursor. */
interface Session {
  engine: Engine;
  settings: Settings;
  snapshot: Snapshot;
  animation: Animation;
  selected: GridPoint | null;
  cursor: GridPoint | null;
}

function isOnBoard(point: GridPoint, snapshot: Snapshot): boolean {
  return point.x >= 0 && point.y >= 0 && point.x < snapshot.width && point.y < snapshot.height;
}

function fitStage(session: Session): void {
  const size = viewSize(session.snapshot.width, session.snapshot.height);
  const stage = element("stage");
  stage.style.aspectRatio = `${size.columns} / ${size.rows}`;
  stage.style.setProperty("--stage-aspect", String(size.columns / size.rows));
}

/** Shows a game that has just started, dealing its tiles in. */
function showNewGame(session: Session): void {
  session.snapshot = session.engine.snapshot();
  session.animation = startedAnimation(
    session.snapshot,
    dealPhase(session.snapshot),
    performance.now(),
  );
  session.selected = null;
  session.cursor = null;
  fitStage(session);
}

/** Starts over with the same settings. */
function restart(session: Session): void {
  session.engine.restart();
  showNewGame(session);
}

function trySwap(session: Session, from: GridPoint, to: GridPoint): void {
  const { snapshot } = session;
  if (isAnimating(session.animation) || !isOnBoard(from, snapshot) || !isOnBoard(to, snapshot)) {
    return;
  }
  const events = session.engine.swap({ one: from, other: to });
  session.snapshot = session.engine.snapshot();
  session.animation = queued(session.animation, phasesFor(events));
}

function tap(session: Session, cell: GridPoint): void {
  if (!isOnBoard(cell, session.snapshot)) {
    session.selected = null;
    return;
  }
  const result = tapped(session.selected, cell);
  session.selected = result.selected;
  if (result.swap) trySwap(session, ...result.swap);
}

/** Arrow keys move the cursor, or swap the selected tile that way. */
function moveCursor(session: Session, direction: Direction): void {
  if (session.selected) {
    trySwap(session, session.selected, stepped(session.selected, direction));
    session.selected = null;
    return;
  }
  const from = session.cursor ?? ORIGIN;
  const next = stepped(from, direction);
  session.cursor = session.cursor && isOnBoard(next, session.snapshot) ? next : from;
}

/** Space or Enter starts a new game once it is over, taps the cursor's cell, or shows the cursor. */
function press(session: Session): void {
  if (session.snapshot.status === "over" && !isAnimating(session.animation)) {
    restart(session);
  } else if (session.cursor) tap(session, session.cursor);
  else session.cursor = ORIGIN;
}

function bindInput(session: Session): void {
  const view = () => viewSize(session.snapshot.width, session.snapshot.height);
  bindPointerInput(element("stage"), view, {
    tap: (cell) => {
      session.cursor = null;
      tap(session, cell);
    },
    swipe: (from, direction) => {
      session.selected = null;
      trySwap(session, from, stepped(from, direction));
    },
  });
  bindKeyInput(window, {
    move: (direction) => {
      moveCursor(session, direction);
    },
    press: () => {
      press(session);
    },
    cancel: () => {
      session.selected = null;
    },
  });
  for (const id of ["restart", "overlay-button"]) {
    element(id).addEventListener("click", () => {
      restart(session);
    });
  }
}

function updateHud({ animation, snapshot }: Session): void {
  const isBusy = isAnimating(animation);
  element("score").textContent = String(isBusy ? animation.score : snapshot.score);
  element("moves").textContent = snapshot.movesLeft === null ? "∞" : String(snapshot.movesLeft);
  const isOver = snapshot.status === "over" && !isBusy;
  element("overlay").hidden = !isOver;
  if (!isOver || snapshot.overReason === null) return;
  element("overlay-title").textContent = OVER_MESSAGES[snapshot.overReason];
  element("overlay-text").textContent = `Final score ${snapshot.score}`;
}

function createSession(engine: Engine, settings: Settings): Session {
  const snapshot = engine.snapshot();
  return {
    engine,
    settings,
    snapshot,
    animation: startedAnimation(snapshot, dealPhase(snapshot), performance.now()),
    selected: null,
    cursor: null,
  };
}

/** Wires input, the settings form, the animation loop, HUD and overlay to an engine and renderer. */
export function startGame(
  createEngine: CreateEngine,
  renderer: SceneRenderer,
  initial: LoadedSettings,
): void {
  getRequiredElement("restart-icon", HTMLImageElement).src = assetUrl(ICONS.restart);
  const session = createSession(createEngine(initial.settings.options), initial.settings);
  bindInput(session);
  const form = getRequiredElement("settings", HTMLFormElement);
  bindSettingsForm(form, initial, (next) => {
    history.replaceState(null, "", settingsQuery(next, location.search));
    session.settings = next;
    session.engine = createEngine(next.options);
    showNewGame(session);
  });

  fitStage(session);
  const frame = (nowMs: number) => {
    session.animation = advanced(session.animation, nowMs);
    const { animation, selected, cursor } = session;
    const { snapshot, settings } = session;
    const { shouldShowIncoming } = settings;
    renderer.render(
      buildScene({ snapshot, animation, nowMs, selected, cursor, shouldShowIncoming }),
    );
    updateHud(session);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
