import { getRequiredItem, isPointInGrid } from "hyway/core";
import type { GridPoint } from "hyway/core";
import type { Tile } from "./types.ts";

/** A board's tiles, row-major; null marks a cleared cell while a move settles. */
export interface Board {
  width: number;
  height: number;
  tiles: readonly (Tile | null)[];
}

export function tileIndex(point: GridPoint, width: number): number {
  return point.y * width + point.x;
}

/** The tile at `point`, or null for a cleared cell; throws a RangeError off the board. */
export function getTile(board: Board, point: GridPoint): Tile | null {
  return getRequiredItem(board.tiles, tileIndex(point, board.width));
}

export function isOnBoard(point: GridPoint, board: Pick<Board, "width" | "height">): boolean {
  return isPointInGrid(point, board.width, board.height);
}

/** True for two cells that share an edge. */
export function isNeighbour(a: GridPoint, b: GridPoint): boolean {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;
}

export function swappedTiles(board: Board, a: GridPoint, b: GridPoint): (Tile | null)[] {
  const tiles = [...board.tiles];
  const i = tileIndex(a, board.width);
  const j = tileIndex(b, board.width);
  [tiles[i], tiles[j]] = [getRequiredItem(tiles, j), getRequiredItem(tiles, i)];
  return tiles;
}

export function clearedTiles(board: Board, cells: readonly GridPoint[]): (Tile | null)[] {
  const tiles = [...board.tiles];
  for (const cell of cells) tiles[tileIndex(cell, board.width)] = null;
  return tiles;
}

/** The tiles once every cell is filled again; throws if one is still empty. */
export function fullTiles(tiles: readonly (Tile | null)[]): Tile[] {
  return tiles.map((tile) => {
    if (tile === null) throw new Error("a settled board has no empty cells");
    return tile;
  });
}
