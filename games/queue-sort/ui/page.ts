import { getRequiredItem, getTrailingRunLength } from "hyway/core";
import type { ListMove } from "hyway/core";
import type { BoardScene, BoardSprite, GamePage, SettingsForm } from "hyway/web";
import { DEFAULT_OPTIONS, type GameEvent, type Options } from "../typescript/src/index.ts";
import type { Engine, Snapshot } from "./engine.ts";

/** What the page keeps from an action or an answer until the next. */
interface Kept {
  readonly events: readonly GameEvent[];
  readonly hint: ListMove[] | null;
}

/** The game as the page shows it. */
interface View extends Snapshot, Kept {}

/** Puts what an action reported in place of what was kept. */
type Report = (events?: readonly GameEvent[]) => void;

const NOTHING_KEPT: Kept = { events: [], hint: null };

/** How many queues stand side by side before the board has another row. */
const MAX_QUEUES_PER_ROW = 8;

/** What the line under the board says. */
function getAdvice(state: View): string {
  if (state.status === "solved") return `Sorted in ${state.moves} moves!`;
  if (state.status === "stuck") return "No pours left: undo or restart.";
  return "Pick a queue, then the queue to pour it into.";
}

/** What it says once the solver has looked for a way. */
function getHintAnswer(state: View, pours: readonly ListMove[] | null): string {
  if (pours === null) return "The solver found no way to sort these queues.";
  return getAdvice(state);
}

/** The rows the queues stand in. */
function getRows(state: View): number {
  const lastPlace = state.queues.length - 1;
  const earlierRows = Math.floor(lastPlace / MAX_QUEUES_PER_ROW);
  return earlierRows + 1;
}

/** The queues in each row, as even as they can be. */
function getColumns(state: View): number {
  const lastPlace = state.queues.length - 1;
  const earlierColumns = Math.floor(lastPlace / getRows(state));
  return earlierColumns + 1;
}

/** The queue, the room above it for a lifted run, and the gap to the next row. */
function getRowHeight(state: View): number {
  return state.queueSize + 1.95;
}

/** The board's width in items. */
function getWidth(state: View): number {
  return getColumns(state) * 1.8 + 0.55;
}

/** The board's height in items. */
function getHeight(state: View): number {
  return getRows(state) * getRowHeight(state);
}

/** The colour of a queue's outline: picked, one of the two queues the hint names, or neither. */
function getLineColour(state: View, place: number): string {
  if (state.selected !== null && state.selected === place) return "#ffd166";
  const pour = state.hint?.[0] ?? null;
  if (pour === null) return "#ffffff73";
  if (pour.from === place || pour.to === place) return "#7ee0ff";
  return "#ffffff73";
}

/** What a screen reader says a queue holds. */
function getContents(queue: readonly number[]): string {
  return queue.length === 0 ? "empty" : queue.join(" ");
}

/** How long a picture takes to slide to another cell, however far, in milliseconds. */
const SLIDE_MS = 150;

/** What the board shows of a snapshot, back to front. */
function getScene(snapshot: View, engine: Engine, report: Report): BoardScene {
  const sprites: BoardSprite[] = [];
  for (let place = 0; place < snapshot.queues.length; place++) {
    const queue = getRequiredItem(snapshot.queues, place);
    const column = place % getColumns(snapshot);
    const row = Math.floor(place / getColumns(snapshot));
    const left = column * 1.8 + 0.55;
    const top = row * getRowHeight(snapshot) + 1.3;
    const isRejected = snapshot.events
      .flatMap((event) => (event.type === "reject" ? [event.to] : []))
      .includes(place);
    const lifted =
      snapshot.selected !== null && snapshot.selected === place ? getTrailingRunLength(queue) : 0;
    sprites.push({
      url: "../svg/tube.svg",
      at: { x: left, y: top },
      size: { width: 1.25, height: snapshot.queueSize + 0.3 },
      blanks: { high: snapshot.queueSize + 0.3, line: getLineColour(snapshot, place) },
      isShaking: isRejected,
      isGlowing: snapshot.events
        .flatMap((event) => (event.type === "fill" ? [event.queue] : []))
        .includes(place),
      name: `Queue ${place + 1}: ${getContents(queue)}`,
      press: () => {
        report(engine.selectQueue(place));
      },
    });
    for (let slot = 0; slot < queue.length; slot++) {
      const rest = top + snapshot.queueSize - slot - 0.85;
      const isRaised = slot >= queue.length - lifted;
      const down = isRaised ? rest - 1.15 : rest;
      sprites.push({
        url: `../svg/item-${getRequiredItem(queue, slot)}.svg`,
        at: { x: left + 0.125, y: down },
        id: place * snapshot.queueSize + slot,
        isDroppingIn: true,
        isShaking: isRejected,
        press: () => {
          report(engine.selectQueue(place));
        },
      });
    }
  }
  return {
    size: { width: getWidth(snapshot), height: getHeight(snapshot) },
    sprites,
    getSlideMs: () => SLIDE_MS,
    moment: snapshot.events,
  };
}

/** What the form asks for. */
const readSettings = (form: SettingsForm): Options => ({
  queueSize: form.getNumber("queueSize"),
  kinds: form.getNumber("kinds"),
  emptyQueues: form.getNumber("emptyQueues"),
});

/** The game's page over the engine of either language: what it shows, and what a player does. */
export function getPage(createEngine: (options: Options) => Engine): GamePage<View> {
  let engine = createEngine(DEFAULT_OPTIONS);
  let kept = NOTHING_KEPT;
  const getView = (): View => ({ ...engine.snapshot(), ...kept });
  const report: Report = (events) => {
    // An action that reports nothing changed nothing, so what is kept still holds.
    if (events === undefined) kept = NOTHING_KEPT;
    else if (events.length > 0) kept = { ...NOTHING_KEPT, events };
  };
  return {
    getSnapshot: getView,
    getScene: (snapshot) => getScene(snapshot, engine, report),
    getTexts: (snapshot) => ({ moves: String(snapshot.moves) }),
    getPictures: () => ({}),
    getStatus: (snapshot) => snapshot.status,
    getMessage: (snapshot) => getAdvice(snapshot),
    buttons: {
      undo: () => {
        report(engine.undo());
      },
      restart: () => {
        engine.restart();
        report();
      },
    },
    questions: {
      hint: () => {
        kept = { ...NOTHING_KEPT, hint: engine.solution() };
        return getHintAnswer(getView(), kept.hint);
      },
    },
    plays: {
      solve: () => {
        report();
        const asked = engine.solution();
        return {
          answer: getHintAnswer(getView(), asked),
          ms: 450,
          steps: (asked ?? []).map((step) => () => {
            report(engine.pour(step.from, step.to));
          }),
        };
      },
    },
    settings: {
      apply: (form) => {
        engine = createEngine(readSettings(form));
        report();
      },
    },
    keys: [],
  };
}
