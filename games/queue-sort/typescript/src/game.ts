import { getRequiredItem } from "hyway/core";
import { MAX_QUEUE_SIZE, MIN_QUEUE_SIZE } from "./constants.ts";
import { deal } from "./deal.ts";
import { resolveOptions } from "./options.ts";
import {
  allowedPours,
  isComplete,
  isSorted,
  movedQueues,
  pourableRun,
  selectableRun,
} from "./queues.ts";
import { findSolution } from "./solver.ts";
import type {
  GameEvent,
  GameState,
  Options,
  Pour,
  Poured,
  Queue,
  Rng,
  Status,
  TurnResult,
} from "./types.ts";

function statusOf(queues: readonly Queue[], queueSize: number): Status {
  if (isSorted(queues, queueSize)) return "solved";
  return allowedPours(queues, queueSize).length === 0 ? "stuck" : "playing";
}

/**
 * A game on the given queues, each listed bottom first. Throws a RangeError on a queue size out of
 * range, no queues, or a queue holding more than the queue size.
 */
export function fromQueues(queues: readonly Queue[], queueSize: number): GameState {
  if (!Number.isInteger(queueSize) || queueSize < MIN_QUEUE_SIZE || queueSize > MAX_QUEUE_SIZE) {
    throw new RangeError(`queue size must be between ${MIN_QUEUE_SIZE} and ${MAX_QUEUE_SIZE}`);
  }
  if (queues.length === 0) throw new RangeError("there must be at least one queue");
  if (queues.some((queue) => queue.length > queueSize)) {
    throw new RangeError("every queue must fit the queue size");
  }
  const copied = queues.map((queue) => [...queue]);
  return {
    queueSize,
    queues: copied,
    start: copied,
    history: [],
    selected: null,
    moves: 0,
    status: statusOf(copied, queueSize),
  };
}

/**
 * Shuffles every item into one full queue per kind, then adds the empty queues. The deal has no
 * complete queue and the solver can sort it. Throws a RangeError on invalid options.
 */
export function newGame(options: Options = {}, random: Rng = Math.random): GameState {
  const resolved = resolveOptions(options);
  return fromQueues(deal(resolved, random), resolved.queueSize);
}

/** True when the top run of `from` can pour onto `to`. */
export function canPour(state: GameState, from: number, to: number): boolean {
  return pourableRun(state.queues, state.queueSize, { from, to }) !== null;
}

/** True when the queue is full of one kind. */
export function isQueueComplete(state: GameState, queue: number): boolean {
  const items = state.queues[queue];
  return items !== undefined && isComplete(items, state.queueSize);
}

/** Pours that sort the queues from here, or null when the solver finds none (see `findSolution`). */
export function solve(state: GameState): Pour[] | null {
  return findSolution(state.queues, state.queueSize);
}

function settledEvents(state: GameState, poured: Poured): GameEvent[] {
  const events: GameEvent[] = [];
  const destination = getRequiredItem(state.queues, poured.to);
  if (isComplete(destination, state.queueSize)) {
    events.push({ type: "fill", queue: poured.to, item: poured.item });
  }
  if (state.status === "solved") events.push({ type: "solve" });
  if (state.status === "stuck") events.push({ type: "stuck" });
  return events;
}

/**
 * Pours the whole top run of `from` onto `to`. It must fit, onto an empty queue or matching items,
 * and a complete queue can't pour; any other pour is rejected and changes only the selection.
 */
export function pour(state: GameState, from: number, to: number): TurnResult {
  const run = pourableRun(state.queues, state.queueSize, { from, to });
  if (run === null) {
    return { state: { ...state, selected: null }, events: [{ type: "reject", from, to }] };
  }
  const poured: Poured = { from, to, ...run };
  const queues = movedQueues(state.queues, poured);
  const next: GameState = {
    ...state,
    queues,
    history: [...state.history, poured],
    selected: null,
    moves: state.moves + 1,
    status: statusOf(queues, state.queueSize),
  };
  return { state: next, events: [{ type: "pour", ...poured }, ...settledEvents(next, poured)] };
}

/**
 * With nothing selected, selects a queue that can pour (not empty or complete). Selecting it again
 * deselects it; selecting another queue pours the selected one into it.
 */
export function selectQueue(state: GameState, queue: number): TurnResult {
  if (state.selected === queue) {
    return { state: { ...state, selected: null }, events: [{ type: "deselect", queue }] };
  }
  if (state.selected !== null) return pour(state, state.selected, queue);
  const run = selectableRun(state.queues, state.queueSize, queue);
  if (run === null) return { state, events: [] };
  return {
    state: { ...state, selected: queue },
    events: [{ type: "select", queue, count: run.count }],
  };
}

/** Takes back the last pour and clears the selection; with no pours, only clears the selection. */
export function undo(state: GameState): TurnResult {
  const last = state.history[state.history.length - 1];
  if (last === undefined) return { state: { ...state, selected: null }, events: [] };
  const queues = movedQueues(state.queues, { ...last, from: last.to, to: last.from });
  return {
    state: {
      ...state,
      queues,
      history: state.history.slice(0, -1),
      selected: null,
      moves: state.moves - 1,
      status: statusOf(queues, state.queueSize),
    },
    events: [{ type: "undo", ...last }],
  };
}

/** The queues as dealt, with no moves. */
export function restart(state: GameState): GameState {
  return fromQueues(state.start, state.queueSize);
}
