import type { GridPoint } from "hyway/core";
import { clearedTiles, fullTiles, isNeighbour, isOnBoard, swappedTiles } from "./board.ts";
import type { Board } from "./board.ts";
import { POINTS_PER_TILE } from "./constants.ts";
import { deal } from "./deal.ts";
import { boardLanes, cellSide as sideOfCell } from "./lanes.ts";
import { findClearing, findMatchedCells, hasMatchingSwap } from "./matching.ts";
import { resolveOptions } from "./options.ts";
import { incomingTiles, refilled } from "./refill.ts";
import type { Settling } from "./refill.ts";
import type {
  GameEvent,
  GameState,
  Lane,
  Options,
  OverReason,
  Rng,
  Side,
  SwapResult,
  Tile,
} from "./types.ts";

function playingState(tiles: Tile[], options: Required<Options>, random: Rng): GameState {
  return {
    width: options.width,
    height: options.height,
    tiles,
    incoming: incomingTiles(boardLanes(options), options.tileKinds, random),
    score: 0,
    moves: 0,
    movesLeft: options.moveLimit,
    status: "playing",
    overReason: null,
    options,
  };
}

/**
 * Deals a full board with no matches and at least one matching swap. If none turns up (an extreme
 * match size for the board), the game starts over with the reason "noMatches".
 * Throws a RangeError on invalid options.
 */
export function newGame(options: Options = {}, random: Rng = Math.random): GameState {
  const resolved = resolveOptions(options);
  const dealt = deal(resolved, random);
  const state = playingState(dealt.tiles, resolved, random);
  return dealt.isPlayable ? state : { ...state, status: "over", overReason: "noMatches" };
}

/** A game on the given rows of tile kinds; the grid's size overrides the width and height options. */
export function fromGrid(
  grid: readonly (readonly Tile[])[],
  options: Options = {},
  random: Rng = Math.random,
): GameState {
  const resolved = resolveOptions({ ...options, width: grid[0]?.length ?? 0, height: grid.length });
  if (grid.some((row) => row.length !== resolved.width)) {
    throw new RangeError("every row must have the same width");
  }
  return playingState(grid.flat(), resolved, random);
}

export function toGrid(state: GameState): Tile[][] {
  return Array.from({ length: state.height }, (_, y) =>
    state.tiles.slice(y * state.width, (y + 1) * state.width),
  );
}

/** The lanes that new tiles enter along, in the order of `state.incoming`. */
export function lanes(state: GameState): Lane[] {
  return boardLanes(state.options);
}

/** The side whose new tiles reach this cell. */
export function cellSide(state: GameState, point: GridPoint): Side {
  return sideOfCell(point, state.options);
}

/** Cells that are part of a line of at least the match size, or of a matching box; empty between moves. */
export function matchedCells(state: GameState): GridPoint[] {
  return findMatchedCells(state, state.options);
}

/** True when some swap of neighbouring tiles lines up a match. */
export function canSwap(state: GameState): boolean {
  return hasMatchingSwap(state, state.options);
}

function isSwapAllowed(state: GameState, from: GridPoint, to: GridPoint): boolean {
  return (
    state.status === "playing" &&
    isOnBoard(from, state) &&
    isOnBoard(to, state) &&
    isNeighbour(from, to)
  );
}

interface Cascade {
  tiles: Tile[];
  incoming: Tile[];
  points: number;
  events: GameEvent[];
}

/** Clears matches and refills, chain after chain, until nothing lines up. */
function cascade(state: GameState, board: Board, random: Rng): Cascade {
  const events: GameEvent[] = [];
  let settling: Settling = { board, incoming: state.incoming };
  let points = 0;
  for (let chain = 1; ; chain++) {
    const { cells, exploded } = findClearing(settling.board, state.options);
    if (cells.length === 0) break;
    const chainPoints = cells.length * POINTS_PER_TILE * chain;
    const cleared = { ...settling.board, tiles: clearedTiles(settling.board, cells) };
    const refill = refilled({ board: cleared, incoming: settling.incoming }, state.options, random);
    events.push(
      { type: "clear", cells, exploded, chain, points: chainPoints },
      { type: "drop", drops: refill.drops, incoming: [...refill.incoming] },
    );
    settling = refill;
    points += chainPoints;
  }
  return {
    tiles: fullTiles(settling.board.tiles),
    incoming: [...settling.incoming],
    points,
    events,
  };
}

function overReason(state: GameState): OverReason | null {
  if (state.movesLeft === 0) return "outOfMoves";
  return canSwap(state) ? null : "noMatches";
}

/**
 * Swaps two neighbouring tiles. A swap that lines up a match clears it, refills from the sides and
 * clears any chains that follow, then counts as a move. Any other swap (or one after the game is over)
 * is rejected and changes nothing.
 */
// eslint-disable-next-line @typescript-eslint/max-params -- `state` stands in for Rust's `&mut self`; same parameters as GameState::swap
export function swap(
  state: GameState,
  from: GridPoint,
  to: GridPoint,
  random: Rng = Math.random,
): SwapResult {
  const rejected: SwapResult = { state, events: [{ type: "reject", from, to }] };
  if (!isSwapAllowed(state, from, to)) return rejected;
  const swapped: Board = { ...state, tiles: swappedTiles(state, from, to) };
  if (findMatchedCells(swapped, state.options).length === 0) return rejected;

  const settled = cascade(state, swapped, random);
  const moved: GameState = {
    ...state,
    tiles: settled.tiles,
    incoming: settled.incoming,
    score: state.score + settled.points,
    moves: state.moves + 1,
    movesLeft: state.movesLeft === null ? null : state.movesLeft - 1,
  };
  const events: GameEvent[] = [{ type: "swap", from, to }, ...settled.events];
  const reason = overReason(moved);
  if (reason === null) return { state: moved, events };
  return {
    state: { ...moved, status: "over", overReason: reason },
    events: [...events, { type: "over", reason }],
  };
}
