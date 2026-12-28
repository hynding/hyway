/**
 * Match tile group: swap neighbouring tiles to line up a group of one kind (3 by default, up to
 * 6). Cleared tiles are refilled from one or more sides of the board, and each side's next tiles
 * wait just outside it. Turn-based, pure and UI-agnostic: `swap` gives the events to animate.
 */

import {
  getEqualBoxPoints,
  getGridItem,
  getGridPoints,
  getRandomInteger,
  getRandomVariedGrid,
  getReplacedGridItems,
  getRequiredItem,
  getRetriedResult,
  getRingDistance,
  getSortedItems,
  getSwappedGridItems,
  hasEqualBox,
  isGridNeighbour,
  isPointInGrid,
  isSameGridPoint,
} from "hyway/core";
import type { GridPoint, GridSize } from "hyway/core";

export type { GridPoint, GridSize };
export type Rng = () => number;

/** The narrowest and shortest board. */
export const MIN_BOARD_LENGTH = 3;

/** The widest and tallest board. */
export const MAX_BOARD_LENGTH = 16;

/** The fewest tiles in a line that clear. */
export const MIN_MATCH_SIZE = 3;

/** The most a line can be asked to have. */
export const MAX_MATCH_SIZE = 6;

/** The fewest kinds of tile: with three, a deal always has one that lines nothing up. */
export const MIN_TILE_KINDS = 3;

/** The most kinds of tile. */
export const MAX_TILE_KINDS = 8;

/** Points for each cleared tile, times the chain. */
export const POINTS_PER_TILE = 10;

/** Boards dealt before a new game settles for one without a swap that lines anything up. */
const MAX_DEALS = 1000;

/** Every side, in the order that breaks ties between equally near ones. */
const EDGES: readonly Edge[] = [
  { side: "top", across: 0, down: 1 },
  { side: "bottom", across: 0, down: -1 },
  { side: "left", across: 1, down: 0 },
  { side: "right", across: -1, down: 0 },
];

export interface Options {
  /** Columns, 3 to 16. */
  width: number;
  /** Rows, 3 to 16. */
  height: number;
  /** Tiles of one kind in a line that clear, 3 to 6. */
  matchSize: number;
  /** Kinds of tile, 3 to 8. */
  tileKinds: number;
  /** Sides that new tiles come in from, each once. */
  sides: Side[];
  /** Moves before the game is over, if there is a limit. */
  moveLimit: number | null;
  /** Whether a filled box of one kind clears too; its size comes from the match size. */
  boxMatches: boolean;
  /** Whether a box also clears every tile within the blast radius. Needs `box matches`. */
  explodingBoxes: boolean;
  /** Steps from a box that an explosion reaches, 1 to half the longest side. */
  blastRadius: number;
}

/** The options a game has unless told otherwise; spread them under the ones to change. */
export const DEFAULT_OPTIONS: Options = {
  width: 8,
  height: 8,
  matchSize: 3,
  tileKinds: 6,
  sides: ["top"],
  moveLimit: 30,
  boxMatches: false,
  explodingBoxes: false,
  blastRadius: 1,
};

/** An edge of the board that new tiles come in from. */
export type Side = "top" | "bottom" | "left" | "right";

export type GameStatus = "playing" | "over";

/** Why a game is over. */
export type OverReason = "movesSpent" | "stuck";

/** The cells of one column or row that a side refills. */
export interface Lane {
  side: Side;
  /** The cell just outside the board where the next tile waits. */
  mouth: GridPoint;
  /** One step inward from the side. */
  step: GridPoint;
  /** The cells it refills, from the side inward. */
  cells: GridPoint[];
}

/** A tile blown up by an exploding box. */
export interface Explosion {
  cell: GridPoint;
  /** Steps from the box. */
  ring: number;
}

/** A tile sliding to a new cell. */
export interface Drop {
  /** Where it starts, outside the board for a new tile. */
  from: GridPoint;
  to: GridPoint;
  tile: number;
  isNew: boolean;
}

/** The cells of the lane at `place` whose tiles are left. */
export interface Clearing {
  place: number;
  kept: GridPoint[];
}

/** What fills one lane, and the tile that then waits outside it. */
export interface Refill {
  drops: Drop[];
  next: number;
}

/** A side, and one step inward from it. */
export interface Edge {
  side: Side;
  across: number;
  down: number;
}

/** Two neighbouring cells. */
export interface TilePair {
  one: GridPoint;
  other: GridPoint;
}

/** The next tile of a lane, just outside the board. */
export interface WaitingTile {
  side: Side;
  cell: GridPoint;
  tile: number;
}

/** What a swap reports, for the renderer to animate. */
export type GameEvent =
  | { type: "swap"; pair: TilePair }
  | { type: "reject"; pair: TilePair }
  | { type: "clear"; cells: GridPoint[]; exploded: Explosion[]; chain: number; points: number }
  | { type: "drop"; drops: Drop[]; incoming: number[] }
  | { type: "over"; reason: OverReason };

export interface GameState {
  options: Options;
  /** The kind of each tile, from 0 up, in rows from the top; full between moves. */
  tiles: number[][];
  /** The lanes that new tiles enter along, side by side. */
  lanes: Lane[];
  /** The next tile of each lane, in the order of `lanes`. */
  incoming: number[];
  score: number;
  moves: number;
  /** What is left of the move limit, if any. */
  movesLeft: number | null;
  status: GameStatus;
  overReason: OverReason | null;
}

export interface SwapResult {
  state: GameState;
  events: GameEvent[];
}

/** The options, once the board's size, tiles and sides are known to work. */
function getCheckedBoard(options: Options): Options {
  if (options.width < MIN_BOARD_LENGTH || options.width > MAX_BOARD_LENGTH) {
    throw new RangeError(`width must be between ${MIN_BOARD_LENGTH} and ${MAX_BOARD_LENGTH}`);
  }
  if (options.height < MIN_BOARD_LENGTH || options.height > MAX_BOARD_LENGTH) {
    throw new RangeError(`height must be between ${MIN_BOARD_LENGTH} and ${MAX_BOARD_LENGTH}`);
  }
  if (options.tileKinds < MIN_TILE_KINDS || options.tileKinds > MAX_TILE_KINDS) {
    throw new RangeError(`tile kinds must be between ${MIN_TILE_KINDS} and ${MAX_TILE_KINDS}`);
  }
  if (options.sides.length === 0) throw new RangeError("sides must name at least one side");
  if (getOpenEdges(options).length < options.sides.length) {
    throw new RangeError("sides must not repeat");
  }
  return options;
}

/** The options, once they are all known to work together. */
export function getCheckedOptions(options: Options): Options {
  const checked = getCheckedBoard(options);
  if (checked.matchSize < MIN_MATCH_SIZE || checked.matchSize > MAX_MATCH_SIZE) {
    throw new RangeError(`match size must be between ${MIN_MATCH_SIZE} and ${MAX_MATCH_SIZE}`);
  }
  if (checked.matchSize > checked.width && checked.matchSize > checked.height) {
    throw new RangeError("match size must fit on the board");
  }
  const moves = checked.moveLimit;
  if (moves !== null && moves === 0) throw new RangeError("move limit must be at least 1");
  return getCheckedBoxes(checked);
}

/** The options, once their boxes are known to work. */
function getCheckedBoxes(options: Options): Options {
  if (options.explodingBoxes && !options.boxMatches) {
    throw new RangeError("exploding boxes need box matches");
  }
  const furthest = getMaxBlastRadius(options.width, options.height);
  if (options.blastRadius < 1 || options.blastRadius > furthest) {
    throw new RangeError("blast radius must be between 1 and half the longest side");
  }
  return options;
}

/** A full board with no matches. */
function getDealtRows(options: Options, random: Rng): number[][] {
  const size = { width: options.width, height: options.height };
  const plan = { size, kinds: options.tileKinds, boxes: getMatchSizes(options) };
  return getRandomVariedGrid(plan, random);
}

/** One try at a board with a swap to make. */
function getPlayableRows(options: Options, random: Rng): number[][] | null {
  const dealt = getDealtRows(options, random);
  if (isPlayable(dealt, options)) return dealt;
  return null;
}

/**
 * A board with a swap to make, or after `max deals` tries (an extreme match size for the board)
 * any deal.
 */
function getStartingRows(options: Options, random: Rng): number[][] {
  const found = getRetriedResult(MAX_DEALS, () => getPlayableRows(options, random));
  if (found === null) return getDealtRows(options, random);
  return found;
}

/** A random kind of tile. */
function getRandomTile(options: Options, random: Rng): number {
  return getRandomInteger(0, options.tileKinds - 1, random);
}

/** A game on a full board, which is over at once if no swap lines anything up. */
function freshGame(tiles: number[][], options: Options, random: Rng): GameState {
  const waysIn = getBoardLanes(options);
  let game: GameState = {
    options,
    tiles,
    lanes: waysIn,
    incoming: waysIn.map(() => getRandomTile(options, random)),
    score: 0,
    moves: 0,
    movesLeft: options.moveLimit,
    status: "playing",
    overReason: null,
  };
  if (!canSwap(game)) {
    game = { ...game, status: "over", overReason: "stuck" };
  }
  return game;
}

/** Deals a full board with no matches and at least one swap that makes one. */
export function newGame(options: Options, random: Rng): GameState {
  const checked = getCheckedOptions(options);
  const rows = getStartingRows(checked, random);
  return freshGame(rows, checked, random);
}

/** A game on the given rows of tile kinds, whose size takes the place of the options' own. */
export function fromRows(rows: number[][], options: Options, random: Rng): GameState {
  if (rows.length === 0) throw new RangeError("there must be at least one row");
  const width = getRequiredItem(rows, 0).length;
  if (!rows.every((row) => row.length === width)) {
    throw new RangeError("every row must have the same width");
  }
  const sized = { ...options, width, height: rows.length };
  return freshGame(rows, sized, random);
}

/** The edges that new tiles come in from. */
function getOpenEdges(options: Options): Edge[] {
  return EDGES.filter((edge) => options.sides.includes(edge.side));
}

/** Steps from an edge to a point. */
function getEdgeDistance(point: GridPoint, edge: Edge, options: Options): number {
  if (edge.side === "top") return point.y;
  if (edge.side === "bottom") return options.height - 1 - point.y;
  if (edge.side === "left") return point.x;
  return options.width - 1 - point.x;
}

/** The side whose new tiles reach a cell. */
function getCellSide(point: GridPoint, options: Options): Side {
  const open = getOpenEdges(options);
  const nearest = getSortedItems(open, (edge) => getEdgeDistance(point, edge, options));
  const winner = getRequiredItem(nearest, 0);
  return winner.side;
}

/** The side of each cell in a row. */
function getRowSides(row: number, options: Options): Side[] {
  const points = Array.from({ length: options.width }, (_, column) => ({ x: column, y: row }));
  return points.map((point) => getCellSide(point, options));
}

/** The side whose new tiles reach each cell, in rows from the top. */
export function getCellSides(state: GameState): Side[][] {
  return Array.from({ length: state.options.height }, (_, row) => getRowSides(row, state.options));
}

/** The point some steps away from another; a count below 0 goes the other way. */
function getPointAlong(start: GridPoint, step: GridPoint, count: number): GridPoint {
  return { x: start.x + step.x * count, y: start.y + step.y * count };
}

/** The cells just outside the board along an edge. */
function getMouths(side: Side, options: Options): GridPoint[] {
  if (side === "top") {
    return Array.from({ length: options.width }, (_, column) => ({ x: column, y: -1 }));
  }
  if (side === "bottom") {
    return Array.from({ length: options.width }, (_, column) => ({ x: column, y: options.height }));
  }
  if (side === "left") {
    return Array.from({ length: options.height }, (_, row) => ({ x: -1, y: row }));
  }
  return Array.from({ length: options.height }, (_, row) => ({ x: options.width, y: row }));
}

/** The lane that starts at a mouth. */
function getLaneAt(mouth: GridPoint, edge: Edge, options: Options): Lane {
  const step = { x: edge.across, y: edge.down };
  const depth = edge.down === 0 ? options.width : options.height;
  const line = Array.from({ length: depth }, (_, index) => getPointAlong(mouth, step, index + 1));
  const cells = line.filter((cell) => getCellSide(cell, options) === edge.side);
  return { side: edge.side, mouth, step, cells };
}

/** The lanes of an edge, without those that have no cells. */
function getEdgeLanes(edge: Edge, options: Options): Lane[] {
  const all = getMouths(edge.side, options).map((mouth) => getLaneAt(mouth, edge, options));
  return all.filter((lane) => lane.cells.length !== 0);
}

/** Every lane, edge by edge. */
function getBoardLanes(options: Options): Lane[] {
  const laneLists = getOpenEdges(options).map((edge) => getEdgeLanes(edge, options));
  return laneLists.flat();
}

function getWaitingTileAt(state: GameState, place: number): WaitingTile {
  const lane = getRequiredItem(state.lanes, place);
  const tile = getRequiredItem(state.incoming, place);
  return { side: lane.side, cell: lane.mouth, tile };
}

/** The next tile of each lane, in the order of `lanes`. */
export function getWaitingTiles(state: GameState): WaitingTile[] {
  return Array.from({ length: state.lanes.length }, (_, place) => getWaitingTileAt(state, place));
}

/** The next tiles of a side's lanes. */
export function getSideQueue(state: GameState, side: Side): number[] {
  const there = getWaitingTiles(state).filter((waiting) => waiting.side === side);
  return there.map((waiting) => waiting.tile);
}

/** A size, and the same one on its side. */
function getBothWays(size: GridSize): GridSize[] {
  const turned = { width: size.height, height: size.width };
  const rest = [turned, ...[]];
  return [size, ...rest];
}

/** The boxes of one kind that clear: a line is a box one cell wide. */
function getMatchSizes(options: Options): GridSize[] {
  const line = { width: options.matchSize, height: 1 };
  const lines = getBothWays(line);
  return [...lines, ...getBoxSizes(options)];
}

/**
 * Every cell in a line of at least the match size, or in a matching box, row by row. There are
 * none between moves.
 */
export function getMatchedPoints(state: GameState): GridPoint[] {
  return getEqualBoxPoints(state.tiles, getMatchSizes(state.options));
}

/** Every cell of the board, row by row. */
function getBoardPoints(options: Options): GridPoint[] {
  const size = { width: options.width, height: options.height };
  return getGridPoints(size);
}

/** Every two cells that share an edge. */
function getTilePairs(options: Options): TilePair[] {
  const points = getBoardPoints(options);
  const lefts = points.filter((point) => point.x + 1 < options.width);
  const tops = points.filter((point) => point.y + 1 < options.height);
  const across = lefts.map((point) => getPairBeside(point, 1, 0));
  const down = tops.map((point) => getPairBeside(point, 0, 1));
  return [...across, ...down];
}

/** A cell and the one some columns and rows further. */
function getPairBeside(one: GridPoint, columns: number, rows: number): TilePair {
  const other = { x: one.x + columns, y: one.y + rows };
  return { one, other };
}

/** Whether swapping two tiles lines up a match. */
function isLiningUp(rows: number[][], pair: TilePair, sizes: GridSize[]): boolean {
  const swapped = getSwappedGridItems(rows, pair.one, pair.other);
  return hasEqualBox(swapped, sizes);
}

/** Whether some swap of neighbouring tiles lines up a match. */
function isPlayable(rows: number[][], options: Options): boolean {
  const sizes = getMatchSizes(options);
  return getTilePairs(options).some((pair) => isLiningUp(rows, pair, sizes));
}

/** Whether some swap of neighbouring tiles lines up a match. */
export function canSwap(state: GameState): boolean {
  return isPlayable(state.tiles, state.options);
}

/** The box that matches for a match size, the short way across. */
export function getBoxSize(matchSize: number): GridSize {
  const corners = matchSize + 1;
  return { width: Math.floor(corners / 2), height: Math.floor(matchSize / 2) + 1 };
}

/** The largest blast radius: half the board's longest side. */
export function getMaxBlastRadius(width: number, height: number): number {
  const longest = Math.max(width, height);
  return Math.floor(longest / 2);
}

/** The boxes that clear, which are none unless box matches are on. */
function getBoxSizes(options: Options): GridSize[] {
  if (!options.boxMatches) return [];
  const filled = getBoxSize(options.matchSize);
  return getBothWays(filled);
}

/** What a cell becomes if the boxes blow it up. */
function getBlast(cell: GridPoint, boxed: GridPoint[]): Explosion {
  const ring = getRingDistance(cell, boxed);
  return { cell, ring };
}

/** The tiles that matched boxes blow up: every other one within the blast radius. */
function getExplosions(state: GameState, matched: GridPoint[], boxed: GridPoint[]): Explosion[] {
  if (!state.options.explodingBoxes || boxed.length === 0) return [];
  const others = getBoardPoints(state.options).filter(
    (point) => !matched.some((each) => isSameGridPoint(each, point)),
  );
  const blasts = others.map((cell) => getBlast(cell, boxed));
  return blasts.filter((blast) => blast.ring <= state.options.blastRadius);
}

/** The drop of a tile that is left in a lane, which may not move. */
function getFall(state: GameState, clearing: Clearing, index: number): Drop {
  const lane = getRequiredItem(state.lanes, clearing.place);
  const cells = lane.cells;
  const kept = clearing.kept;
  const gap = cells.length - kept.length;
  const from = getRequiredItem(kept, index);
  const to = getRequiredItem(cells, gap + index);
  const tile = getGridItem(state.tiles, from);
  return { from, to, tile, isNew: false };
}

/** The drop of a new tile: the first of the queue goes deepest. */
function getEntry(lane: Lane, queue: number[], index: number): Drop {
  const gap = queue.length - 1;
  const from = getPointAlong(lane.mouth, lane.step, -index);
  const to = getRequiredItem(lane.cells, gap - 1 - index);
  const tile = getRequiredItem(queue, index);
  return { from, to, tile, isNew: true };
}

/** What fills the cleared cells of a lane. */
function getLaneRefill(state: GameState, clearing: Clearing, random: Rng): Refill {
  const lane = getRequiredItem(state.lanes, clearing.place);
  const left = clearing.kept.length;
  const gap = lane.cells.length - left;
  const waiting = getRequiredItem(state.incoming, clearing.place);
  const fresh = Array.from({ length: gap }, () => getRandomTile(state.options, random));
  const queue = [waiting, ...fresh];
  const falls = Array.from({ length: left }, (_, index) => getFall(state, clearing, index));
  const moving = falls.filter((drop) => !isSameGridPoint(drop.from, drop.to));
  const entries = Array.from({ length: gap }, (_, index) => getEntry(lane, queue, index));
  const drops = [...moving, ...entries];
  const next = getRequiredItem(queue, gap);
  return { drops, next };
}

/** What cleared cells leave of the lane at `place`. */
function getClearingAt(state: GameState, place: number, cleared: GridPoint[]): Clearing {
  const lane = getRequiredItem(state.lanes, place);
  const kept = lane.cells.filter((cell) => !cleared.some((each) => isSameGridPoint(each, cell)));
  return { place, kept };
}

/** Fills the cleared cells of every lane. */
function refillBoard(state: GameState, cleared: GridPoint[], random: Rng): SwapResult {
  const events: GameEvent[] = [];
  let game = state;
  const clearings = Array.from({ length: game.lanes.length }, (_, place) =>
    getClearingAt(game, place, cleared),
  );
  const refills = clearings.map((clearing) => getLaneRefill(game, clearing, random));
  const dropLists = refills.map((refill) => refill.drops);
  const drops = dropLists.flat();
  const landings = drops.map((drop) => drop.to);
  const landed = drops.map((drop) => drop.tile);
  game = {
    ...game,
    tiles: getReplacedGridItems(game.tiles, landings, landed),
    incoming: refills.map((refill) => refill.next),
  };
  events.push({ type: "drop", drops, incoming: game.incoming });
  return { state: game, events };
}

/** Whether two cells are neighbours on the board and swapping their tiles lines up a match. */
function isSwapAllowed(state: GameState, pair: TilePair): boolean {
  if (state.status !== "playing" || !isGridNeighbour(pair.one, pair.other)) return false;
  if (!isPointInGrid(pair.one, state.options.width, state.options.height)) return false;
  if (!isPointInGrid(pair.other, state.options.width, state.options.height)) return false;
  return isLiningUp(state.tiles, pair, getMatchSizes(state.options));
}

/** Clears what matches and refills the board, chain after chain, until nothing lines up. */
function settle(state: GameState, chain: number, random: Rng): SwapResult {
  const events: GameEvent[] = [];
  let game = state;
  const matched = getMatchedPoints(game);
  if (matched.length === 0) return { state: game, events };
  const boxed = getEqualBoxPoints(game.tiles, getBoxSizes(game.options));
  const exploded = getExplosions(game, matched, boxed);
  const blasted = exploded.map((blast) => blast.cell);
  const cells = getBoardPoints(game.options).filter(
    (point) =>
      matched.some((each) => isSameGridPoint(each, point)) ||
      blasted.some((each) => isSameGridPoint(each, point)),
  );
  const points = cells.length * POINTS_PER_TILE * chain;
  game = { ...game, score: game.score + points };
  events.push({ type: "clear", cells, exploded, chain, points });
  const refillBoardResult = refillBoard(game, cells, random);
  game = refillBoardResult.state;
  events.push(...refillBoardResult.events);
  const settleResult = settle(game, chain + 1, random);
  game = settleResult.state;
  events.push(...settleResult.events);
  return { state: game, events };
}

/**
 * Swaps two neighbouring tiles. A swap that lines up a match clears it, refills from the sides
 * and clears any chains that follow, then counts as a move. Any other swap (or one after the
 * game is over) is rejected and changes nothing.
 */
export function swap(state: GameState, pair: TilePair, random: Rng): SwapResult {
  const events: GameEvent[] = [];
  let game = state;
  const isAllowed = isSwapAllowed(game, pair);
  if (!isAllowed) {
    events.push({ type: "reject", pair });
    return { state: game, events };
  }
  game = { ...game, tiles: getSwappedGridItems(game.tiles, pair.one, pair.other) };
  events.push({ type: "swap", pair });
  const settleResult = settle(game, 1, random);
  game = settleResult.state;
  events.push(...settleResult.events);
  const countMoveResult = countMove(game);
  game = countMoveResult.state;
  events.push(...countMoveResult.events);
  return { state: game, events };
}

function endGame(state: GameState, reason: OverReason): SwapResult {
  const events: GameEvent[] = [];
  let game = state;
  game = { ...game, status: "over", overReason: reason };
  events.push({ type: "over", reason });
  return { state: game, events };
}

/** Counts a move, and ends the game after the last one. */
function countMove(state: GameState): SwapResult {
  const events: GameEvent[] = [];
  let game = state;
  game = { ...game, moves: game.moves + 1 };
  const limit = game.movesLeft;
  if (limit === null) {
    if (!canSwap(game)) {
      const endGameResult = endGame(game, "stuck");
      game = endGameResult.state;
      events.push(...endGameResult.events);
    }
    return { state: game, events };
  }
  game = { ...game, movesLeft: limit - 1 };
  if (limit === 1) {
    const endGameResult = endGame(game, "movesSpent");
    game = endGameResult.state;
    events.push(...endGameResult.events);
    return { state: game, events };
  }
  if (!canSwap(game)) {
    const endGameResult = endGame(game, "stuck");
    game = endGameResult.state;
    events.push(...endGameResult.events);
  }
  return { state: game, events };
}
