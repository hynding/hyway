/**
 * Queue sort: pour the top run of one queue onto another until every queue holds one kind. A
 * run pours whole, onto an empty queue or matching items. Turn-based, pure and UI-agnostic:
 * each move gives the events to animate, and a solver finds pours that finish the game.
 */

import {
  getChunkedItems,
  getCountedItems,
  getDepthFirstSteps,
  getMovedItems,
  getPositionalNumber,
  getRequiredItem,
  getRetriedResult,
  getShuffledArray,
  getSortedItems,
  getTrailingRunLength,
} from "hyway/core";
import type { ListMove } from "hyway/core";

export type { ListMove };
export type Rng = () => number;

/** The fewest items a queue has room for. */
export const MIN_QUEUE_SIZE = 2;

/** The most items a queue has room for. */
export const MAX_QUEUE_SIZE = 8;

/** The fewest kinds of item a game is dealt with. */
export const MIN_KINDS = 2;

/** The most kinds of item a game is dealt with. */
export const MAX_KINDS = 12;

/** The fewest queues that start empty. */
export const MIN_EMPTY_QUEUES = 1;

/** The most queues that start empty. */
export const MAX_EMPTY_QUEUES = 4;

/** Deals tried before a new game settles for one the solver may not finish. */
const MAX_DEALS = 49;

/** Distinct boards the solver looks at before it gives up. */
const MAX_SOLVER_BOARDS = 50000;

export interface Options {
  /** Items one queue holds, 2 to 8. */
  queueSize: number;
  /** Kinds of item, 2 to 12; each fills one queue. */
  kinds: number;
  /** Queues that start empty, 1 to 4. */
  emptyQueues: number;
}

/** The options a game has unless told otherwise; spread them under the ones to change. */
export const DEFAULT_OPTIONS: Options = {
  queueSize: 4,
  kinds: 6,
  emptyQueues: 2,
};

/** Whether the queues are still being sorted. */
export type GameStatus = "playing" | "solved" | "stuck";

/** The queues and how much each holds. */
export interface Board {
  /** The items in each queue, bottom first. An item is its kind, from 1 up. */
  queues: number[][];
  /** Items one queue holds. */
  queueSize: number;
}

/** What a move reports, for the renderer to animate. Queues are numbered from 0. */
export type GameEvent =
  | { type: "select"; queue: number; count: number }
  | { type: "deselect"; queue: number }
  | { type: "pour"; from: number; to: number; count: number }
  | { type: "reject"; from: number; to: number }
  | { type: "undo"; from: number; to: number; count: number }
  | { type: "fill"; queue: number }
  | { type: "solve" }
  | { type: "stuck" };

export interface GameState {
  board: Board;
  /** The queues as dealt, for restart. */
  start: Board;
  /** Every pour since the start, oldest first, for undo. */
  history: ListMove[];
  /** The queue whose top run is picked up, if any. */
  selected: number | null;
  status: GameStatus;
}

export interface TurnResult {
  state: GameState;
  events: GameEvent[];
}

/** Every item shuffled into full queues, one per kind, then the empty queues. */
function getDealtBoard(options: Options, random: Rng): Board {
  const items = getCountedItems(
    options.kinds * options.queueSize,
    (place) => Math.floor(place / options.queueSize) + 1,
  );
  const shuffled = getShuffledArray(items, random);
  const fullQueues = getChunkedItems(shuffled, options.queueSize);
  const spareQueues = getCountedItems(options.emptyQueues, () => []);
  return { queues: [...fullQueues, ...spareQueues], queueSize: options.queueSize };
}

/** One try at a board that has no complete queue and that the solver can sort. */
function getPlayableBoard(options: Options, random: Rng): Board | null {
  const dealt = getDealtBoard(options, random);
  if (dealt.queues.some((queue) => isFilled(queue, dealt.queueSize))) return null;
  if (getFoundSolution(dealt) !== null) return dealt;
  return null;
}

/**
 * A playable board, or after `max deals` tries (only likely with one empty queue and many
 * kinds) any deal.
 */
function getStartingBoard(options: Options, random: Rng): Board {
  const playable = getRetriedResult(MAX_DEALS, () => getPlayableBoard(options, random));
  if (playable === null) return getDealtBoard(options, random);
  return playable;
}

/** Shuffles every item into one full queue per kind, then adds the empty queues. */
export function newGame(options: Options, random: Rng): GameState {
  if (options.queueSize < MIN_QUEUE_SIZE || options.queueSize > MAX_QUEUE_SIZE) {
    throw new RangeError(`queue size must be between ${MIN_QUEUE_SIZE} and ${MAX_QUEUE_SIZE}`);
  }
  if (options.kinds < MIN_KINDS || options.kinds > MAX_KINDS) {
    throw new RangeError(`kinds must be between ${MIN_KINDS} and ${MAX_KINDS}`);
  }
  if (options.emptyQueues < MIN_EMPTY_QUEUES || options.emptyQueues > MAX_EMPTY_QUEUES) {
    throw new RangeError(
      `empty queues must be between ${MIN_EMPTY_QUEUES} and ${MAX_EMPTY_QUEUES}`,
    );
  }
  const dealt = getStartingBoard(options, random);
  return fromBoard(dealt);
}

/**
 * The board a table of rows shows: each row a queue, bottom first, with 0 for an empty slot.
 * Every queue holds as many items as a row is long.
 */
export function getFilledBoard(rows: number[][]): Board {
  const queues = rows.map((row) => getFilledSlots(row));
  const queueSize = rows.length === 0 ? 0 : getRequiredItem(rows, 0).length;
  return { queues, queueSize };
}

function getFilledSlots(row: number[]): number[] {
  return row.filter((item) => item > 0);
}

/** A game on the given board. */
export function fromBoard(board: Board): GameState {
  if (board.queues.length === 0) throw new RangeError("there must be at least one queue");
  if (board.queueSize < MIN_QUEUE_SIZE || board.queueSize > MAX_QUEUE_SIZE) {
    throw new RangeError(`queue size must be between ${MIN_QUEUE_SIZE} and ${MAX_QUEUE_SIZE}`);
  }
  if (board.queues.some((queue) => queue.length > board.queueSize)) {
    throw new RangeError("every queue must fit the queue size");
  }
  const game: GameState = {
    board,
    start: board,
    history: [],
    selected: null,
    status: getSettledStatus(board),
  };
  return game;
}

/** The kinds a game with these options is dealt. */
export function getAllKinds(options: Options): number[] {
  return getCountedItems(options.kinds, (place) => place + 1);
}

/** How many items of a kind there are in all the queues. */
export function getItemCount(state: GameState, kind: number): number {
  const items = state.board.queues.flat();
  const alike = items.filter((item) => item === kind);
  return alike.length;
}

/**
 * How many items lie on top of a queue and pour together: 0 when there is no such queue, or it
 * is empty or complete.
 */
function getLiftableCount(board: Board, place: number): number {
  if (place >= board.queues.length) return 0;
  const queue = getRequiredItem(board.queues, place);
  const run = getTrailingRunLength(queue);
  return run === board.queueSize ? 0 : run;
}

/**
 * How many items a pour moves, or 0 when it is not allowed: the whole top run must fit onto an
 * empty queue or one with the same top.
 */
function getPourableCount(board: Board, from: number, to: number): number {
  const run = getLiftableCount(board, from);
  if (run === 0 || from === to || to >= board.queues.length) return 0;
  const target = getRequiredItem(board.queues, to);
  if (target.length + run > board.queueSize) return 0;
  if (target.length === 0) return run;
  const source = getRequiredItem(board.queues, from);
  return getRequiredItem(target, target.length - 1) === getRequiredItem(source, source.length - 1)
    ? run
    : 0;
}

/** The board after the items of a pour have moved. */
function getPouredBoard(board: Board, pour: ListMove): Board {
  const queues = getMovedItems(board.queues, pour);
  return { ...board, queues };
}

/** Whether the top run of the queue `from` can pour onto the queue `to`. */
export function canPour(state: GameState, from: number, to: number): boolean {
  return getPourableCount(state.board, from, to) > 0;
}

/** Whether the queue is full of one kind. */
export function isQueueComplete(state: GameState, queue: number): boolean {
  if (queue >= state.board.queues.length) return false;
  const items = getRequiredItem(state.board.queues, queue);
  return isFilled(items, state.board.queueSize);
}

/**
 * Pours the whole top run of `from` onto `to`. It must fit, onto an empty queue or matching
 * items, and a complete queue can't pour; any other pour is rejected and changes only the
 * selection.
 */
export function pour(state: GameState, from: number, to: number): TurnResult {
  const events: GameEvent[] = [];
  let game = state;
  game = { ...game, selected: null };
  const count = getPourableCount(game.board, from, to);
  if (count === 0) {
    events.push({ type: "reject", from, to });
    return { state: game, events };
  }
  const madePour = { from, to, count };
  game = {
    ...game,
    board: getPouredBoard(game.board, madePour),
    history: [...game.history, madePour],
  };
  game = { ...game, status: getSettledStatus(game.board) };
  events.push({ type: "pour", from, to, count });
  if (isQueueComplete(game, to)) events.push({ type: "fill", queue: to });
  if (game.status === "solved") events.push({ type: "solve" });
  if (game.status === "stuck") events.push({ type: "stuck" });
  return { state: game, events };
}

/**
 * With nothing selected, selects a queue that can pour (not empty or complete). Selecting it
 * again deselects it; selecting another queue pours the selected one into it.
 */
export function selectQueue(state: GameState, queue: number): TurnResult {
  const events: GameEvent[] = [];
  let game = state;
  const source = game.selected;
  if (source !== null && source === queue) {
    game = { ...game, selected: null };
    events.push({ type: "deselect", queue });
    return { state: game, events };
  }
  if (source === null) {
    const count = getLiftableCount(game.board, queue);
    if (count === 0) return { state: game, events };
    game = { ...game, selected: queue };
    events.push({ type: "select", queue, count });
    return { state: game, events };
  }
  const pourResult = pour(game, source, queue);
  game = pourResult.state;
  events.push(...pourResult.events);
  return { state: game, events };
}

/** Takes back the last pour and clears the selection; with no pours, only clears the selection. */
export function undo(state: GameState): TurnResult {
  const events: GameEvent[] = [];
  let game = state;
  game = { ...game, selected: null };
  if (game.history.length === 0) return { state: game, events };
  const last = getRequiredItem(game.history, game.history.length - 1);
  const back = { from: last.to, to: last.from, count: last.count };
  game = { ...game, board: getPouredBoard(game.board, back), history: game.history.slice(0, -1) };
  game = { ...game, status: getSettledStatus(game.board) };
  events.push({ type: "undo", from: last.from, to: last.to, count: last.count });
  return { state: game, events };
}

/** Goes back to the queues as dealt, with no moves. */
export function restart(state: GameState): GameState {
  let game = state;
  game = { ...game, board: game.start, history: [], selected: null };
  game = { ...game, status: getSettledStatus(game.board) };
  return game;
}

/** Whether a pour only moves a queue of one kind to another place. */
function isMovingEverything(board: Board, pour: ListMove): boolean {
  const source = getRequiredItem(board.queues, pour.from);
  return source.length === pour.count;
}

/** Whether the queue at `place` is not the first empty one. */
function isLaterEmpty(board: Board, place: number): boolean {
  for (let earlier = 0; earlier < place; earlier++) {
    if (getRequiredItem(board.queues, earlier).length === 0) return true;
  }
  return false;
}

/** The pours worth trying, onto matching items first and then into the first empty queue. */
function getUsefulPours(board: Board): ListMove[] {
  const pours = getAllowedPours(board);
  const ontoItems = pours.filter((pour) => getRequiredItem(board.queues, pour.to).length !== 0);
  const kept: ListMove[] = [];
  for (const pour of pours) {
    if (
      getRequiredItem(board.queues, pour.to).length === 0 &&
      !isMovingEverything(board, pour) &&
      !isLaterEmpty(board, pour.to)
    ) {
      kept.push(pour);
    }
  }
  return [...ontoItems, ...kept];
}

/**
 * What tells boards apart: each queue as one number, in ascending order, since queues in any
 * order are the same to the solver.
 */
function getBoardKey(board: Board): number[] {
  const codes = board.queues.map((queue) => getPositionalNumber(queue, MAX_KINDS + 1));
  return getSortedItems(codes, (code) => code);
}

/** Pours that sort a board's queues, or nothing when the solver finds none. */
function getFoundSolution(board: Board): ListMove[] | null {
  return getDepthFirstSteps(board, MAX_SOLVER_BOARDS, {
    getSteps: (node) => getUsefulPours(node),
    getNextNode: (node, pour) => getPouredBoard(node, pour),
    isGoal: (node) => isSorted(node),
    getKey: (node) => getBoardKey(node),
  });
}

/**
 * Pours that sort the queues from here, or nothing when the solver finds none. Not always the
 * fewest.
 */
export function getSolution(state: GameState): ListMove[] | null {
  return getFoundSolution(state.board);
}

/** Whether a queue is full of one kind. */
function isFilled(queue: number[], queueSize: number): boolean {
  return getTrailingRunLength(queue) === queueSize;
}

/** Whether every queue is empty or full of one kind. */
function isSorted(board: Board): boolean {
  return board.queues.every((queue) => queue.length === 0 || isFilled(queue, board.queueSize));
}

/** Every pour the rules allow, by the queue it is from and then the one it is to. */
function getAllowedPours(board: Board): ListMove[] {
  const count = board.queues.length;
  const pours: ListMove[] = [];
  for (let place = 0; place < count * count; place++) {
    const pour = getTriedPour(board, Math.floor(place / count), place % count);
    if (pour.count > 0) pours.push(pour);
  }
  return pours;
}

/** A pour with the items it would move, which are none when it is not allowed. */
function getTriedPour(board: Board, from: number, to: number): ListMove {
  const count = getPourableCount(board, from, to);
  return { from, to, count };
}

function getSettledStatus(board: Board): GameStatus {
  if (isSorted(board)) return "solved";
  const pours = getAllowedPours(board);
  if (pours.length === 0) return "stuck";
  return "playing";
}
