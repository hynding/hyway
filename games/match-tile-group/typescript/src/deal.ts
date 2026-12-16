import { getRandomItem } from "hyway/core";
import type { GridPoint } from "hyway/core";
import { tileIndex } from "./board.ts";
import type { Board } from "./board.ts";
import { MAX_DEAL_ATTEMPTS } from "./constants.ts";
import { boxCells, boxShapes, hasMatchingSwap } from "./matching.ts";
import type { Options, Rng, Tile } from "./types.ts";

export interface Deal {
  tiles: Tile[];
  /** False when no board with a matching swap turned up in `MAX_DEAL_ATTEMPTS` tries. */
  isPlayable: boolean;
}

const LEFTWARD: GridPoint = { x: -1, y: 0 };
const UPWARD: GridPoint = { x: 0, y: -1 };

/** The `count` cells next to `point`, stepping away from it by `step`; some may be off the board. */
function cellsBefore(point: GridPoint, step: GridPoint, count: number): GridPoint[] {
  return Array.from({ length: count }, (_, i) => ({
    x: point.x + step.x * (i + 1),
    y: point.y + step.y * (i + 1),
  }));
}

/** The tile that fills every one of the cells, or null if they differ or leave the board. */
function repeatedTile(board: Board, cells: readonly GridPoint[]): Tile | null {
  if (cells.some((cell) => cell.x < 0 || cell.y < 0)) return null;
  const tiles = cells.map((cell) => board.tiles[tileIndex(cell, board.width)]);
  const first = tiles[0] ?? null;
  return tiles.every((tile) => tile === first) ? first : null;
}

/** The already dealt cells of each box whose bottom-right corner is `point`. */
function boxesEndingAt(point: GridPoint, matchSize: number): GridPoint[][] {
  return boxShapes(matchSize).map((shape) => {
    const corner = { x: point.x - shape.width + 1, y: point.y - shape.height + 1 };
    return boxCells(corner, shape).filter((cell) => cell.x !== point.x || cell.y !== point.y);
  });
}

/**
 * Kinds that would not make a match at `point` with the tiles already dealt above and to its left.
 * Every unsafe kind is the tile to the left or above, so three kinds always leave one.
 */
function safeTiles(board: Board, point: GridPoint, options: Required<Options>): Tile[] {
  const before = options.matchSize - 1;
  const lines = [LEFTWARD, UPWARD].map((step) => cellsBefore(point, step, before));
  const boxes = options.boxMatches ? boxesEndingAt(point, options.matchSize) : [];
  const unsafe = [...lines, ...boxes].map((cells) => repeatedTile(board, cells));
  const kinds = Array.from({ length: options.tileKinds }, (_, tile) => tile);
  return kinds.filter((tile) => !unsafe.includes(tile));
}

/** A full board with no matches, filled row by row. */
function dealtTiles(options: Required<Options>, random: Rng): Tile[] {
  const { width, height } = options;
  const tiles: Tile[] = [];
  const board: Board = { width, height, tiles };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const tile = getRandomItem(safeTiles(board, { x, y }, options), random);
      if (tile === null) {
        throw new Error("at least three tile kinds leave a safe tile for every cell");
      }
      tiles.push(tile);
    }
  }
  return tiles;
}

/** Deals boards until one has a swap that makes a match, up to `MAX_DEAL_ATTEMPTS`. */
export function deal(options: Required<Options>, random: Rng): Deal {
  let tiles: Tile[] = [];
  for (let attempt = 0; attempt < MAX_DEAL_ATTEMPTS; attempt++) {
    tiles = dealtTiles(options, random);
    if (hasMatchingSwap({ width: options.width, height: options.height, tiles }, options)) {
      return { tiles, isPlayable: true };
    }
  }
  return { tiles, isPlayable: false };
}
