import { getEqualRuns } from "hyway/core";
import type { GridPoint } from "hyway/core";
import { swappedTiles } from "./board.ts";
import type { Board } from "./board.ts";
import type { Tile } from "./types.ts";

function markRuns(line: readonly (Tile | null)[], matchSize: number, mark: (index: number) => void): void {
  for (const run of getEqualRuns(line, matchSize)) {
    if (line[run.start] === null) continue;
    for (let i = run.start; i < run.start + run.length; i++) mark(i);
  }
}

/** Every cell in a line of at least `matchSize` tiles of one kind, row by row. */
export function findMatchedCells(board: Board, matchSize: number): GridPoint[] {
  const { width, height, tiles } = board;
  const matched = new Array<boolean>(tiles.length).fill(false);
  for (let y = 0; y < height; y++) {
    const row = tiles.slice(y * width, (y + 1) * width);
    markRuns(row, matchSize, (x) => (matched[y * width + x] = true));
  }
  for (let x = 0; x < width; x++) {
    const column = Array.from({ length: height }, (_, y) => tiles[y * width + x]);
    markRuns(column, matchSize, (y) => (matched[y * width + x] = true));
  }
  const cells: GridPoint[] = [];
  matched.forEach((isMatched, i) => {
    if (isMatched) cells.push({ x: i % width, y: Math.floor(i / width) });
  });
  return cells;
}

export function isSwapMatching(board: Board, a: GridPoint, b: GridPoint, matchSize: number): boolean {
  const tiles = swappedTiles(board, a, b);
  return findMatchedCells({ ...board, tiles }, matchSize).length > 0;
}

/** True when some swap of neighbouring tiles lines up a match. */
export function hasMatchingSwap(board: Board, matchSize: number): boolean {
  for (let y = 0; y < board.height; y++) {
    for (let x = 0; x < board.width; x++) {
      const here = { x, y };
      const right = { x: x + 1, y };
      const below = { x, y: y + 1 };
      if (x + 1 < board.width && isSwapMatching(board, here, right, matchSize)) return true;
      if (y + 1 < board.height && isSwapMatching(board, here, below, matchSize)) return true;
    }
  }
  return false;
}
