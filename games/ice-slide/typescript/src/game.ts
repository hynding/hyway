import { getRequiredItem, isSameGridPoint } from "hyway/core";
import { slidePath } from "./board.ts";
import { generateLevel } from "./generating.ts";
import { resolveOptions } from "./options.ts";
import { solve } from "./solving.ts";
import type {
  Cell,
  Direction,
  GameEvent,
  GameState,
  GameStatus,
  GridPoint,
  Level,
  Options,
  Rng,
  SlideResult,
} from "./types.ts";

/** The level at its start, with its par worked out by the solver. */
function startLevel(level: Level): GameState {
  const state: GameState = {
    level,
    piece: level.start,
    gems: level.gems,
    moves: 0,
    par: null,
    status: "playing",
  };
  return { ...state, par: solve(state)?.length ?? null };
}

/** A new, solvable level. Throws a RangeError on invalid options. */
export function newGame(options: Options = {}, random: Rng = Math.random): GameState {
  return startLevel(generateLevel(resolveOptions(options), random));
}

/** A game on the given rows of cells. Throws a RangeError unless there is exactly one piece. */
export function fromGrid(grid: readonly (readonly Cell[])[]): GameState {
  const cellsOf = (kind: Cell): GridPoint[] =>
    grid.flatMap((row, y) => row.flatMap((cell, x) => (cell === kind ? [{ x, y }] : [])));
  const [start, ...otherPieces] = cellsOf("piece");
  if (start === undefined || otherPieces.length > 0) {
    throw new RangeError("the board must have one piece");
  }
  const width = grid[0]?.length ?? 0;
  return startLevel({
    width,
    height: grid.length,
    rocks: cellsOf("rock"),
    gems: cellsOf("gem"),
    start,
  });
}

/** Rows of cells as the board shows them now. */
export function toGrid(state: GameState): Cell[][] {
  const { width, height } = state.level;
  const grid = Array.from({ length: height }, () => Array<Cell>(width).fill("ice"));
  const mark = (points: readonly GridPoint[], cell: Cell) => {
    for (const point of points) getRequiredItem(grid, point.y)[point.x] = cell;
  };
  mark(state.level.rocks, "rock");
  mark(state.gems, "gem");
  mark([state.piece], "piece");
  return grid;
}

const unmoved = (state: GameState): SlideResult => ({ state, moved: false, events: [] });

/**
 * Slides the piece until a rock or the edge stops it, collecting every gem on the way. A blocked
 * slide, or one after the level is won, changes nothing and costs no move.
 */
export function slide(state: GameState, direction: Direction): SlideResult {
  if (state.status === "won") return unmoved(state);
  const path = slidePath(state.level, state.piece, direction);
  const to = path[path.length - 1];
  if (to === undefined) return unmoved(state);
  const collected = path.filter((point) => state.gems.some((gem) => isSameGridPoint(gem, point)));
  const gems = state.gems.filter((gem) => !collected.some((point) => isSameGridPoint(gem, point)));
  // A level with no gems to begin with is only for trying out slides, so it is never won.
  const status: GameStatus = collected.length > 0 && gems.length === 0 ? "won" : "playing";
  const events: GameEvent[] = [
    { type: "slide", from: state.piece, to },
    ...collected.map((at): GameEvent => ({ type: "collect", at })),
    ...(status === "won" ? [{ type: "win" } as const] : []),
  ];
  return {
    state: { ...state, piece: to, gems, moves: state.moves + 1, status },
    moved: true,
    events,
  };
}

/** The same level from its start: the piece back where it began and every gem back in place. */
export function restart(state: GameState): GameState {
  const { level } = state;
  return { ...state, piece: level.start, gems: level.gems, moves: 0, status: "playing" };
}
