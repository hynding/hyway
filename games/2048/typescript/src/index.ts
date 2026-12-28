/**
 * 2048: slide the tiles, merge equal ones and reach the target. Pure and UI-agnostic: a turn
 * gives the events to animate, and every tile keeps its id while it moves.
 */

import {
  getGridItem,
  getJoinedPairs,
  getMatchingPoints,
  getRandomBoolean,
  getRandomInteger,
  getRandomUnoccupiedIndex,
  getRequiredItem,
  getSortedItems,
  isGridNeighbour,
  isSameGridPoint,
} from "hyway/core";
import type { Direction, GridPoint } from "hyway/core";

export type { Direction, GridPoint };
export type Rng = () => number;

/** What a spawned tile usually is. */
export const COMMON_VALUE = 2;

/** What a spawned tile is with the probability `four chance`. */
export const RARE_VALUE = 4;

export interface Options {
  /** Rows and columns. */
  size: number;
  /** The tile that wins the game. */
  target: number;
  /** Probability that a spawned tile is a 4 instead of a 2. */
  fourChance: number;
  /** Tiles every game starts with. */
  startTiles: number;
  /** Additional start tiles on top of `start tiles`. */
  extraStartTiles: number;
  /** Whether the extra count is random, from none to all of `extra start tiles`. */
  randomStartTiles: boolean;
}

/** The options a game has unless told otherwise; spread them under the ones to change. */
export const DEFAULT_OPTIONS: Options = {
  size: 4,
  target: 2048,
  fourChance: 0.1,
  startTiles: 2,
  extraStartTiles: 0,
  randomStartTiles: false,
};

export type GameStatus = "playing" | "won" | "lost";

export interface Tile {
  /** Stable across moves, so a UI can animate the same element. */
  id: number;
  value: number;
  at: GridPoint;
}

/** What a turn reports, for the renderer to animate. */
export type GameEvent =
  | { type: "move"; id: number; from: GridPoint; to: GridPoint }
  | { type: "merge"; first: number; second: number; into: number; at: GridPoint; value: number }
  | { type: "spawn"; id: number; at: GridPoint; value: number };

export interface GameState {
  options: Options;
  tiles: Tile[];
  score: number;
  /** The highest score of the games played in a row. */
  best: number;
  status: GameStatus;
  /** Whether the target was reached and the player chose to go on. */
  hasContinued: boolean;
  nextId: number;
}

export interface MoveResult {
  state: GameState;
  events: GameEvent[];
}

export function newGame(options: Options, random: Rng): MoveResult {
  const events: GameEvent[] = [];
  let game: GameState = {
    options,
    tiles: [],
    score: 0,
    best: 0,
    status: "playing",
    hasContinued: false,
    nextId: 1,
  };
  const addStartTilesResult = addStartTiles(game, random);
  game = addStartTilesResult.state;
  events.push(...addStartTilesResult.events);
  return { state: game, events };
}

/** Starts over with the same options; the best score and the ids already given are kept. */
export function playAgain(state: GameState, random: Rng): MoveResult {
  const events: GameEvent[] = [];
  let game = state;
  game = { ...game, tiles: [], score: 0, status: "playing", hasContinued: false };
  const addStartTilesResult = addStartTiles(game, random);
  game = addStartTilesResult.state;
  events.push(...addStartTilesResult.events);
  return { state: game, events };
}

/** A game on the given rows of values, where 0 is an empty cell. */
export function fromBoard(board: number[][], options: Options): GameState {
  let game: GameState = {
    options: { ...options, size: board.length },
    tiles: [],
    score: 0,
    best: 0,
    status: "playing",
    hasContinued: false,
    nextId: 1,
  };
  const filled = getMatchingPoints(board, (value) => value > 0);
  for (const cell of filled) {
    const value = getGridItem(board, cell);
    game = addTile(game, value, cell);
  }
  game = updateStatus(game);
  return game;
}

function addStartTiles(state: GameState, random: Rng): MoveResult {
  const events: GameEvent[] = [];
  let game = state;
  const extra = game.options.randomStartTiles
    ? getRandomInteger(0, game.options.extraStartTiles, random)
    : game.options.extraStartTiles;
  for (let turn = 0; turn < game.options.startTiles + extra; turn++) {
    const spawnTileResult = spawnTile(game, random);
    game = spawnTileResult.state;
    events.push(...spawnTileResult.events);
  }
  game = updateStatus(game);
  return { state: game, events };
}

function addTile(state: GameState, value: number, at: GridPoint): GameState {
  let game = state;
  const tile = { id: game.nextId, value, at };
  game = { ...game, tiles: [...game.tiles, tile], nextId: game.nextId + 1 };
  return game;
}

/** Adds a 2 or a 4 on a random empty cell, if there is one. */
function spawnTile(state: GameState, random: Rng): MoveResult {
  const events: GameEvent[] = [];
  let game = state;
  const occupied = game.tiles.map((tile) => tile.at.y * game.options.size + tile.at.x);
  const index = getRandomUnoccupiedIndex(game.options.size * game.options.size, occupied, random);
  if (index === null) return { state: game, events };
  const value = getRandomBoolean(game.options.fourChance, random) ? RARE_VALUE : COMMON_VALUE;
  const at = { x: index % game.options.size, y: Math.floor(index / game.options.size) };
  events.push({ type: "spawn", id: game.nextId, at, value });
  game = addTile(game, value, at);
  return { state: game, events };
}

/** The value of the tile on a cell, 0 for an empty one. */
function getShownValue(state: GameState, point: GridPoint): number {
  const found = state.tiles.filter((tile) => isSameGridPoint(tile.at, point));
  if (found.length === 0) return 0;
  return getRequiredItem(found, 0).value;
}

/** Rows of values as the board shows them now; 0 is an empty cell. */
export function getBoard(state: GameState): number[][] {
  return Array.from({ length: state.options.size }, (_, y) =>
    Array.from({ length: state.options.size }, (_, x) => getShownValue(state, { x, y })),
  );
}

/** The row a tile slides along, or its column when it slides up or down. */
function getTileLine(tile: Tile, direction: Direction): number {
  if (direction === "up" || direction === "down") return tile.at.x;
  return tile.at.y;
}

/** How far along its line a tile is: lowest nearest the edge it slides to. */
function getTilePlace(tile: Tile, direction: Direction): number {
  const at = tile.at;
  if (direction === "left") return at.x;
  if (direction === "right") return -at.x;
  if (direction === "up") return at.y;
  return -at.y;
}

/**
 * The cell of the board that `spot` is on when tiles slide left, turned to the direction they
 * slide in: `x` counts from the edge they slide to and `y` counts the lines.
 */
function getLineCell(state: GameState, direction: Direction, spot: GridPoint): GridPoint {
  if (direction === "left") return spot;
  const farPlace = state.options.size - 1 - spot.x;
  if (direction === "right") return { x: farPlace, y: spot.y };
  if (direction === "up") return { x: spot.y, y: spot.x };
  return { x: spot.y, y: farPlace };
}

/** Puts a tile on the cell it slides to, or merges two into a new one there. */
function settle(state: GameState, group: Tile[], cell: GridPoint): MoveResult {
  const events: GameEvent[] = [];
  let game = state;
  const tile = getRequiredItem(group, 0);
  const second = getRequiredItem(group, group.length - 1);
  const isMerging = group.length === 2;
  for (const moved of group) {
    if (isMerging || !isSameGridPoint(moved.at, cell)) {
      events.push({ type: "move", id: moved.id, from: moved.at, to: cell });
    }
  }
  if (isMerging) {
    const value = tile.value + second.value;
    events.push({
      type: "merge",
      first: tile.id,
      second: second.id,
      into: game.nextId,
      at: cell,
      value,
    });
    game = { ...game, score: game.score + value };
    game = addTile(game, value, cell);
  } else {
    const settled = { ...tile, at: cell };
    game = { ...game, tiles: [...game.tiles, settled] };
  }
  return { state: game, events };
}

/** Slides every tile toward an edge, without adding one. */
export function slide(state: GameState, direction: Direction): MoveResult {
  const events: GameEvent[] = [];
  let game = state;
  const before = game.tiles;
  game = { ...game, tiles: [] };
  for (let line = 0; line < game.options.size; line++) {
    const row = before.filter((tile) => getTileLine(tile, direction) === line);
    const sorted = getSortedItems(row, (tile) => getTilePlace(tile, direction));
    const groups = getJoinedPairs(sorted, (first, second) => first.value === second.value);
    for (let place = 0; place < groups.length; place++) {
      const group = getRequiredItem(groups, place);
      const spot = { x: place, y: line };
      const cell = getLineCell(game, direction, spot);
      const settleResult = settle(game, group, cell);
      game = settleResult.state;
      events.push(...settleResult.events);
    }
  }
  game = { ...game, best: Math.max(game.best, game.score) };
  return { state: game, events };
}

/** Whether a cell is empty or two neighbours are equal. */
export function canMove(state: GameState): boolean {
  if (state.tiles.length < state.options.size * state.options.size) return true;
  return state.tiles.some((tile) =>
    state.tiles.some((other) => tile.value === other.value && isGridNeighbour(tile.at, other.at)),
  );
}

function updateStatus(state: GameState): GameState {
  let game = state;
  if (!game.hasContinued && game.tiles.some((tile) => tile.value >= game.options.target)) {
    game = { ...game, status: "won" };
  } else if (canMove(game)) {
    game = { ...game, status: "playing" };
  } else {
    game = { ...game, status: "lost" };
  }
  return game;
}

/** The player goes on after reaching the target. */
export function continueGame(state: GameState): GameState {
  if (state.status !== "won") return state;
  return { ...state, hasContinued: true, status: "playing" };
}

/** Whether a tile is not where it was when the tiles were `earlier`. */
function hasChangedSince(state: GameState, earlier: Tile[]): boolean {
  return state.tiles.some(
    (tile) => !earlier.some((other) => other.id === tile.id && isSameGridPoint(other.at, tile.at)),
  );
}

/**
 * A whole turn. Changes nothing when the slide changes nothing, and once the game is won or lost.
 */
export function move(state: GameState, direction: Direction, random: Rng): MoveResult {
  const events: GameEvent[] = [];
  let game = state;
  if (game.status !== "playing") return { state: game, events };
  const earlier = game.tiles;
  const slideResult = slide(game, direction);
  game = slideResult.state;
  events.push(...slideResult.events);
  if (!hasChangedSince(game, earlier)) return { state: game, events };
  const spawnTileResult = spawnTile(game, random);
  game = spawnTileResult.state;
  events.push(...spawnTileResult.events);
  game = updateStatus(game);
  return { state: game, events };
}
