import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";
import { bindPageLeave } from "hyway/web/input/bindPageLeave";
import { DEFAULT_OPTIONS, type GameEvent, type ListMove } from "../typescript/src/index.ts";
import type { Options } from "../typescript/src/index.ts";
import type { Engine, Snapshot } from "./engine.ts";
import type { BoardRenderer } from "./renderer.ts";

/** Makes the engine of a new game with the player's settings. */
type CreateEngine = (options: Options) => Engine;

/** Time between pours when the solution plays itself. */
const AUTOPLAY_STEP_MS = 450;

const element = (id: string) => getRequiredElement(id, HTMLElement);
const numberInput = (id: string) => getRequiredElement(id, HTMLInputElement);

/** What the page shows besides the engine's state. */
interface Session {
  engine: Engine;
  renderer: BoardRenderer;
  events: readonly GameEvent[];
  hint: ListMove | null;
  /** Replaces the status line until the next action. */
  message: string | null;
}

interface Autoplay {
  start(pours: readonly ListMove[]): void;
  stop(): void;
}

function statusText(snapshot: Snapshot): string {
  if (snapshot.status === "solved") return `Sorted in ${String(snapshot.moves)} moves!`;
  if (snapshot.status === "stuck") return "No pours left: undo or restart.";
  return "Pick a queue, then the queue to pour it into.";
}

function readSettings(): Options {
  return {
    queueSize: numberInput("queue-size").valueAsNumber,
    kinds: numberInput("kinds").valueAsNumber,
    emptyQueues: numberInput("empty-queues").valueAsNumber,
  };
}

function draw(session: Session): void {
  const snapshot = session.engine.snapshot();
  session.renderer.render({ snapshot, events: session.events, hint: session.hint });
  element("moves").textContent = String(snapshot.moves);
  element("status").textContent = session.message ?? statusText(snapshot);
  element("stage").dataset.status = snapshot.status;
}

/** Draws the result of an action, which clears the hint and any message. */
function show(session: Session, events: readonly GameEvent[]): void {
  session.events = events;
  session.hint = null;
  session.message = null;
  draw(session);
}

function solution(session: Session): ListMove[] | null {
  const pours = session.engine.solution();
  if (pours === null) session.message = "The solver found no way to sort these queues.";
  return pours;
}

/** Plays pours one at a time until they run out or `stop` is called. */
function createAutoplay(session: Session): Autoplay {
  let timer: ReturnType<typeof setInterval> | null = null;
  const stop = () => {
    if (timer !== null) clearInterval(timer);
    timer = null;
  };
  const start = (pours: readonly ListMove[]) => {
    stop();
    const remaining = [...pours];
    timer = setInterval(() => {
      const next = remaining.shift();
      if (next === undefined) stop();
      else show(session, session.engine.pour(next.from, next.to));
    }, AUTOPLAY_STEP_MS);
  };
  return { start, stop };
}

/** The buttons under the board; any of them stops the solution playing. */
function controls(session: Session, autoplay: Autoplay): Record<string, () => void> {
  return {
    undo: () => {
      show(session, session.engine.undo());
    },
    restart: () => {
      session.engine.restart();
      show(session, []);
    },
    hint: () => {
      session.hint = solution(session)?.[0] ?? null;
      session.events = [];
      draw(session);
    },
    solve: () => {
      autoplay.start(solution(session) ?? []);
      draw(session);
    },
  };
}

function bindControls(session: Session, autoplay: Autoplay, createEngine: CreateEngine): void {
  for (const [id, action] of Object.entries(controls(session, autoplay))) {
    getRequiredElement(id, HTMLButtonElement).addEventListener("click", () => {
      autoplay.stop();
      action();
    });
  }
  getRequiredElement("settings", HTMLFormElement).addEventListener("submit", (event) => {
    event.preventDefault();
    autoplay.stop();
    session.engine = createEngine(readSettings());
    show(session, []);
  });
}

/** Wires the buttons, settings and HUD to an engine and renderer. Both UIs and both engines use this. */
export function startGame(createEngine: CreateEngine, renderer: BoardRenderer): void {
  const session: Session = {
    engine: createEngine(DEFAULT_OPTIONS),
    renderer,
    events: [],
    hint: null,
    message: null,
  };
  const autoplay = createAutoplay(session);
  renderer.onQueueClick((queue) => {
    autoplay.stop();
    show(session, session.engine.selectQueue(queue));
  });
  bindControls(session, autoplay, createEngine);
  // Solve carries on from wherever the queues are, so stopping loses nothing.
  bindPageLeave(window, () => {
    autoplay.stop();
  });
  draw(session);
}
