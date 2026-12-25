/**
 * Ice slide: slide a piece across the ice until a rock or the edge stops it, and collect
 * every gem in as few slides as you can. Levels are generated from a seed and always solvable;
 * the solver gives each level its par. Pure and UI-agnostic: `slide` gives the events to animate.
 */

import {
  getMatchingPoints,
  getOpenPath,
  getRandomSubset,
  getRandomWalk,
  getRequiredItem,
  getRetriedResult,
  getVisitingDirections,
  isPointInGrid,
  isSameGridPoint,
} from "hyway/core";
import type { Direction, GridPoint } from "hyway/core";

export type { Direction, GridPoint };
export type Rng = () => number;

/** The narrowest and shortest board. */
export const MIN_BOARD_LENGTH = 4;

/** The widest and tallest board. */
export const MAX_BOARD_LENGTH = 16;

/** The fewest gems a generated level has. */
export const MIN_GEMS = 1;

/** The solver keeps one bit per gem, so its work can double with each. */
export const MAX_GEMS = 12;

/** Random slides per gem when a level is made; gems go only where these slides passed. */
const SLIDES_PER_GEM = 3;

/** Levels tried before giving up on options that leave too little room to slide. */
const GENERATION_ATTEMPTS = 100;

/** How a level is generated. */
export interface Options {
  /** Columns, 4 to 16. */
  width: number;
  /** Rows, 4 to 16. */
  height: number;
  /** Rocks on the board, at most half of its cells. */
  rocks: number;
  /** Gems to collect, 1 to 12. */
  gems: number;
}

/** The options a game has unless told otherwise; spread them under the ones to change. */
export const DEFAULT_OPTIONS: Options = {
  width: 8,
  height: 8,
  rocks: 10,
  gems: 5,
};

/** What one cell of the board shows. */
export type Cell = "ice" | "rock" | "gem" | "piece";

/** Whether the level is still being played. */
export type GameStatus = "playing" | "won";

/** A level as it starts: where the rocks and gems are and where the piece begins. */
export interface Level {
  width: number;
  height: number;
  rocks: GridPoint[];
  gems: GridPoint[];
  start: GridPoint;
}

/** What a slide reports, for the renderer to animate. */
export type GameEvent =
  | { type: "slide"; from: GridPoint; to: GridPoint }
  | { type: "collect"; at: GridPoint }
  | { type: "win" };

/** A level and how far it has been played. */
export interface GameState {
  level: Level;
  piece: GridPoint;
  /** The gems not collected yet, in the level's order. */
  gems: GridPoint[];
  moves: number;
  /** The fewest slides that solve the level from its start, if it can be solved. */
  par: number | null;
  status: GameStatus;
}

export interface SlideResult {
  state: GameState;
  events: GameEvent[];
}

/** One try at a level; nothing when the random slides passed fewer cells than there are gems. */
function getTriedLevel(options: Options, random: Rng): Level | null {
  const width = options.width;
  const height = options.height;
  const cells = Array.from({ length: width * height }, (_, index) => ({
    x: index % width,
    y: Math.floor(index / width),
  }));
  const placed = getRandomSubset(cells, options.rocks + 1, random);
  const start = getRequiredItem(placed, 0);
  const bare = { width, height, rocks: placed.slice(1), gems: [], start };
  const plan = { start, stepCount: options.gems * SLIDES_PER_GEM };
  const passed = getRandomWalk(
    plan,
    (cell, direction) => getSlidePath(bare, cell, direction),
    random,
  );
  if (passed.length < options.gems) return null;
  const gems = getRandomSubset(passed, options.gems, random);
  return { ...bare, gems };
}

/** The level at its start, with its par worked out by the solver. */
function startLevel(level: Level): GameState {
  let game: GameState = {
    level,
    piece: level.start,
    gems: level.gems,
    moves: 0,
    par: null,
    status: "playing",
  };
  game = { ...game, par: getSolution(game)?.length ?? null };
  return game;
}

/** A new game on a level that can be solved. */
export function newGame(options: Options, random: Rng): GameState {
  if (options.width < MIN_BOARD_LENGTH || options.width > MAX_BOARD_LENGTH) {
    throw new RangeError(`width must be between ${MIN_BOARD_LENGTH} and ${MAX_BOARD_LENGTH}`);
  }
  if (options.height < MIN_BOARD_LENGTH || options.height > MAX_BOARD_LENGTH) {
    throw new RangeError(`height must be between ${MIN_BOARD_LENGTH} and ${MAX_BOARD_LENGTH}`);
  }
  if (options.gems < MIN_GEMS || options.gems > MAX_GEMS) {
    throw new RangeError(`gems must be between ${MIN_GEMS} and ${MAX_GEMS}`);
  }
  if (options.rocks > Math.floor((options.width * options.height) / 2)) {
    throw new RangeError("rocks must be at most half of the board");
  }
  const level = getRetriedResult(GENERATION_ATTEMPTS, () => getTriedLevel(options, random));
  if (level === null) throw new RangeError("could not generate a level with these options");
  return startLevel(level);
}

/** A game on the given rows of cells. */
export function fromGrid(grid: Cell[][]): GameState {
  const pieces = getMatchingPoints(grid, (shown) => shown === "piece");
  if (pieces.length !== 1) throw new RangeError("the board must have one piece");
  const rocks = getMatchingPoints(grid, (shown) => shown === "rock");
  const gems = getMatchingPoints(grid, (shown) => shown === "gem");
  const level = {
    width: getRequiredItem(grid, 0).length,
    height: grid.length,
    rocks,
    gems,
    start: getRequiredItem(pieces, 0),
  };
  return startLevel(level);
}

function getShownCell(state: GameState, point: GridPoint): Cell {
  if (isSameGridPoint(point, state.piece)) return "piece";
  if (state.gems.some((each) => isSameGridPoint(each, point))) return "gem";
  if (state.level.rocks.some((each) => isSameGridPoint(each, point))) return "rock";
  return "ice";
}

/** Rows of cells as the board shows them now. */
export function getGrid(state: GameState): Cell[][] {
  return Array.from({ length: state.level.height }, (_, y) =>
    Array.from({ length: state.level.width }, (_, x) => getShownCell(state, { x, y })),
  );
}

function isClear(level: Level, point: GridPoint): boolean {
  return (
    isPointInGrid(point, level.width, level.height) &&
    !level.rocks.some((each) => isSameGridPoint(each, point))
  );
}

/**
 * The cells a piece passes on a slide, ending where it stops; gems never stop it. Empty when
 * the first cell is already blocked.
 */
function getSlidePath(level: Level, place: GridPoint, direction: Direction): GridPoint[] {
  return getOpenPath(place, direction, (point) => isClear(level, point));
}

/**
 * Slides the piece until a rock or the edge stops it, collecting every gem on the way.
 * A blocked slide, or one after the level is won, changes nothing and costs no move.
 */
export function slide(state: GameState, direction: Direction): SlideResult {
  const events: GameEvent[] = [];
  let game = state;
  if (game.status === "won") return { state: game, events };
  const path = getSlidePath(game.level, game.piece, direction);
  if (path.length === 0) return { state: game, events };
  const stopped = getRequiredItem(path, path.length - 1);
  const collected = path.filter((cell) => game.gems.some((each) => isSameGridPoint(each, cell)));
  events.push({ type: "slide", from: game.piece, to: stopped });
  game = {
    ...game,
    piece: stopped,
    moves: game.moves + 1,
    gems: game.gems.filter((gem) => !collected.some((each) => isSameGridPoint(each, gem))),
  };
  for (const cell of collected) {
    events.push({ type: "collect", at: cell });
  }
  if (collected.length !== 0 && game.gems.length === 0) {
    game = { ...game, status: "won" };
    events.push({ type: "win" });
  }
  return { state: game, events };
}

/** The same level from its start: the piece back where it began and every gem back in place. */
export function restart(state: GameState): GameState {
  return {
    ...state,
    piece: state.level.start,
    gems: state.level.gems,
    moves: 0,
    status: "playing",
  };
}

/**
 * The fewest slides that collect every gem left, from where the piece is now; empty when none
 * are left and nothing when they cannot all be collected.
 */
export function getSolution(state: GameState): Direction[] | null {
  return getVisitingDirections(state.piece, state.gems, (cell, direction) =>
    getSlidePath(state.level, cell, direction),
  );
}

/** The first slide of the solution from here, if there is one. */
export function getHint(state: GameState): Direction | null {
  return getSolution(state)?.[0] ?? null;
}
