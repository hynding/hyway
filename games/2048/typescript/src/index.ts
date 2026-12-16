/**
 * 2048 game logic. Pure and UI-agnostic: every function returns a new state
 * and a list of events a renderer can use to drive animations.
 */

import {
  getMergedLine,
  getRandomBoolean,
  getRandomInteger,
  getRandomItem,
  getRequiredItem,
  getUnoccupiedIndices,
} from "hyway/core";
import type { Direction } from "hyway/core";

export type { Direction };
export type Rng = () => number; // returns [0, 1)

export interface Position {
  row: number;
  col: number;
}

export interface Tile {
  /** Stable across moves so a UI can animate the same element. */
  id: number;
  value: number;
  row: number;
  col: number;
}

export type GameStatus = "playing" | "won" | "lost";

export interface GameState {
  size: number;
  tiles: Tile[];
  score: number;
  best: number;
  status: GameStatus;
  /** True once the target was reached and the player chose to continue. */
  keepPlaying: boolean;
  nextId: number;
  /** The rules this game was started with; `move` and `spawnTile` follow them. */
  options: Options;
}

export interface Options {
  size?: number;
  target?: number;
  /** Probability that a spawned tile is a 4 instead of a 2. */
  fourChance?: number;
  /** Tiles every game starts with. Default 2. */
  startTiles?: number;
  /** Additional start tiles on top of `startTiles`. Default 0. */
  extraStartTiles?: number;
  /**
   * If false (default) the total is exactly `startTiles + extraStartTiles`.
   * If true, the extra count is random: between 0 and `extraStartTiles`.
   */
  randomStartTiles?: boolean;
}

export type GameEvent =
  | { type: "move"; id: number; from: Position; to: Position }
  | { type: "merge"; ids: [number, number]; into: number; at: Position; value: number }
  | { type: "spawn"; id: number; at: Position; value: number };

export interface MoveResult {
  state: GameState;
  moved: boolean;
  scoreGained: number;
  events: GameEvent[];
}

/** A spawned tile is usually a 2; with probability `fourChance` it is a 4. */
const COMMON_SPAWN_VALUE = 2;
const RARE_SPAWN_VALUE = 4;

const DEFAULTS = { size: 4, target: 2048, fourChance: 0.1, startTiles: 2, extraStartTiles: 0 };

export function newGame(rng: Rng = Math.random, options: Options = {}, best = 0): MoveResult {
  let state: GameState = {
    size: options.size ?? DEFAULTS.size,
    tiles: [],
    score: 0,
    best,
    status: "playing",
    keepPlaying: false,
    nextId: 1,
    options,
  };
  const events: GameEvent[] = [];
  const extra = options.extraStartTiles ?? DEFAULTS.extraStartTiles;
  const extraCount = options.randomStartTiles === true ? getRandomInteger(0, extra, rng) : extra;
  const count = (options.startTiles ?? DEFAULTS.startTiles) + extraCount;
  for (let i = 0; i < count; i++) {
    const spawned = spawnTile(state, rng);
    state = spawned.state;
    events.push(...spawned.events);
  }
  return { state: updateStatus(state), moved: true, scoreGained: 0, events };
}

/** Row-major grid of tile values; 0 is empty. Handy for rendering/tests. */
export function toGrid(state: GameState): number[][] {
  const grid = Array.from({ length: state.size }, () => Array<number>(state.size).fill(0));
  for (const t of state.tiles) getRequiredItem(grid, t.row)[t.col] = t.value;
  return grid;
}

/** Build a state from a grid of values (0 = empty). */
export function fromGrid(grid: number[][], score = 0, options: Options = {}): GameState {
  const tiles: Tile[] = [];
  let nextId = 1;
  grid.forEach((row, r) => {
    row.forEach((value, c) => {
      if (value > 0) tiles.push({ id: nextId++, value, row: r, col: c });
    });
  });
  return updateStatus({
    size: grid.length,
    tiles,
    score,
    best: score,
    status: "playing",
    keepPlaying: false,
    nextId,
    options,
  });
}

export function emptyCells(state: GameState): Position[] {
  const n = state.size;
  return getUnoccupiedIndices(
    n * n,
    state.tiles.map((t) => t.row * n + t.col),
  ).map((i) => ({
    row: Math.floor(i / n),
    col: i % n,
  }));
}

const unmoved = (state: GameState): MoveResult => ({
  state,
  moved: false,
  scoreGained: 0,
  events: [],
});

/** Adds a 2 or a 4 on a random empty cell, following the state's `fourChance`. */
export function spawnTile(state: GameState, rng: Rng): MoveResult {
  const at = getRandomItem(emptyCells(state), rng);
  if (at === null) return unmoved(state);
  const value = getRandomBoolean(state.options.fourChance ?? DEFAULTS.fourChance, rng)
    ? RARE_SPAWN_VALUE
    : COMMON_SPAWN_VALUE;
  const tile: Tile = { id: state.nextId, value, row: at.row, col: at.col };
  return {
    state: { ...state, tiles: [...state.tiles, tile], nextId: state.nextId + 1 },
    moved: true,
    scoreGained: 0,
    events: [{ type: "spawn", id: tile.id, at, value }],
  };
}

/** Applies a move without spawning a new tile. */
/** Maps a position along a line to board coordinates, leading edge first. */
type LinePositions = (line: number, position: number) => Position;

function getLinePositions(direction: Direction, size: number): LinePositions {
  const last = size - 1;
  switch (direction) {
    case "left":
      return (line, position) => ({ row: line, col: position });
    case "right":
      return (line, position) => ({ row: line, col: last - position });
    case "up":
      return (line, position) => ({ row: position, col: line });
    case "down":
      return (line, position) => ({ row: last - position, col: line });
  }
}

/** What a slide has built so far; the slide steps below add to it line by line. */
interface SlideProgress {
  tiles: Tile[];
  events: GameEvent[];
  scoreGained: number;
  nextId: number;
  hasMoved: boolean;
}

const moveEvent = (tile: Tile, to: Position): GameEvent => ({
  type: "move",
  id: tile.id,
  from: { row: tile.row, col: tile.col },
  to,
});

function shiftTile(progress: SlideProgress, tile: Tile, to: Position): void {
  progress.tiles.push({ ...tile, row: to.row, col: to.col });
  if (tile.row === to.row && tile.col === to.col) return;
  progress.hasMoved = true;
  progress.events.push(moveEvent(tile, to));
}

function mergeTiles(progress: SlideProgress, [first, second]: [Tile, Tile], to: Position): void {
  const tile: Tile = {
    id: progress.nextId++,
    value: first.value + second.value,
    row: to.row,
    col: to.col,
  };
  progress.tiles.push(tile);
  progress.scoreGained += tile.value;
  progress.events.push(moveEvent(first, to), moveEvent(second, to), {
    type: "merge",
    ids: [first.id, second.id],
    into: tile.id,
    at: to,
    value: tile.value,
  });
  progress.hasMoved = true;
}

function slideLine(
  progress: SlideProgress,
  cells: (Tile | null)[],
  to: (index: number) => Position,
) {
  const merged = getMergedLine(
    cells,
    (a, b) => a.value === b.value,
    (a, b) => ({ ...a, value: a.value + b.value }),
  );
  merged.forEach(({ sources }, target) => {
    const tiles = sources
      .map((source) => getRequiredItem(cells, source))
      .filter((tile) => tile !== null);
    const first = getRequiredItem(tiles, 0);
    const second = tiles[1];
    if (second === undefined) shiftTile(progress, first, to(target));
    else mergeTiles(progress, [first, second], to(target));
  });
}

/** Applies a move without spawning a new tile. */
export function slide(state: GameState, direction: Direction): MoveResult {
  const size = state.size;
  const positions = getLinePositions(direction, size);
  const byCell = new Map<number, Tile>(state.tiles.map((t) => [t.row * size + t.col, t]));
  const progress: SlideProgress = {
    tiles: [],
    events: [],
    scoreGained: 0,
    nextId: state.nextId,
    hasMoved: false,
  };
  for (let line = 0; line < size; line++) {
    const cells = Array.from({ length: size }, (_, position) => {
      const at = positions(line, position);
      return byCell.get(at.row * size + at.col) ?? null;
    });
    slideLine(progress, cells, (index) => positions(line, index));
  }
  if (!progress.hasMoved) return unmoved(state);
  const { tiles, events, scoreGained, nextId } = progress;
  const score = state.score + scoreGained;
  return {
    state: { ...state, tiles, score, best: Math.max(state.best, score), nextId },
    moved: true,
    scoreGained,
    events,
  };
}

/** Full turn: slide, spawn a tile if anything changed, then update status. */
export function move(state: GameState, direction: Direction, rng: Rng = Math.random): MoveResult {
  if (state.status === "lost" || (state.status === "won" && !state.keepPlaying)) {
    return unmoved(state);
  }
  const slid = slide(state, direction);
  if (!slid.moved) return slid;
  const spawned = spawnTile(slid.state, rng);
  return {
    state: updateStatus(spawned.state),
    moved: true,
    scoreGained: slid.scoreGained,
    events: [...slid.events, ...spawned.events],
  };
}

export function canMove(state: GameState): boolean {
  if (emptyCells(state).length > 0) return true;
  const grid = toGrid(state);
  // Out-of-range neighbours read as undefined, which never equals a tile value.
  return grid.some((row, r) =>
    row.some((value, c) => value === row[c + 1] || value === grid[r + 1]?.[c]),
  );
}

/** Player chooses to keep playing after reaching the target. */
export function continueGame(state: GameState): GameState {
  return state.status === "won" ? { ...state, status: "playing", keepPlaying: true } : state;
}

function updateStatus(state: GameState): GameState {
  const target = state.options.target ?? DEFAULTS.target;
  let status: GameStatus = "playing";
  if (!state.keepPlaying && state.tiles.some((t) => t.value >= target)) status = "won";
  else if (!canMove(state)) status = "lost";
  return status === state.status ? state : { ...state, status };
}
