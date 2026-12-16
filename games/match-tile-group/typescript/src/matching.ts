import { getEqualRuns } from "hyway/core";
import type { GridPoint } from "hyway/core";
import { swappedTiles } from "./board.ts";
import type { Board } from "./board.ts";
import type { BoxSize, Explosion, Options, Tile } from "./types.ts";

/** The options that decide what clears. */
export type MatchRules = Pick<
  Required<Options>,
  "matchSize" | "boxMatches" | "explodingBoxes" | "blastRadius"
>;

/** What a settled board clears in one chain: every cleared cell (exploded ones too) and the explosions. */
export interface Clearing {
  cells: GridPoint[];
  exploded: Explosion[];
}

/** The box that matches for a match size: 2 by 2 for 3, 2 by 3 for 4, 3 by 3 for 5, 3 by 4 for 6. */
export function boxSize(matchSize: number): BoxSize {
  return { short: Math.floor((matchSize + 1) / 2), long: Math.floor(matchSize / 2) + 1 };
}

/** The box both ways round, as width and height; once when it is square. */
export function boxShapes(matchSize: number): { width: number; height: number }[] {
  const { short, long } = boxSize(matchSize);
  const shapes = [{ width: short, height: long }];
  if (long !== short) shapes.push({ width: long, height: short });
  return shapes;
}

type Mask = boolean[];

function markRuns(
  line: readonly (Tile | null)[],
  matchSize: number,
  mark: (index: number) => void,
): void {
  for (const run of getEqualRuns(line, matchSize)) {
    if (line[run.start] === null) continue;
    for (let i = run.start; i < run.start + run.length; i++) mark(i);
  }
}

function lineMask(board: Board, matchSize: number): Mask {
  const { width, height, tiles } = board;
  const matched: Mask = new Array<boolean>(tiles.length).fill(false);
  for (let y = 0; y < height; y++) {
    markRuns(
      tiles.slice(y * width, (y + 1) * width),
      matchSize,
      (x) => (matched[y * width + x] = true),
    );
  }
  for (let x = 0; x < width; x++) {
    const column = Array.from({ length: height }, (_, y) => tiles[y * width + x]);
    markRuns(column, matchSize, (y) => (matched[y * width + x] = true));
  }
  return matched;
}

/** The cells of a box with its top-left corner at `corner`. */
export function boxCells(corner: GridPoint, shape: { width: number; height: number }): GridPoint[] {
  return Array.from({ length: shape.width * shape.height }, (_, i) => ({
    x: corner.x + (i % shape.width),
    y: corner.y + Math.floor(i / shape.width),
  }));
}

function isFilledBox(board: Board, cells: readonly GridPoint[]): boolean {
  const first = board.tiles[cells[0].y * board.width + cells[0].x];
  return (
    first !== null && cells.every((cell) => board.tiles[cell.y * board.width + cell.x] === first)
  );
}

/** Every placement of a box on the board, as its cells. */
function boxPlacements(board: Board, shape: { width: number; height: number }): GridPoint[][] {
  const placements: GridPoint[][] = [];
  for (let y = 0; y + shape.height <= board.height; y++) {
    for (let x = 0; x + shape.width <= board.width; x++) {
      placements.push(boxCells({ x, y }, shape));
    }
  }
  return placements;
}

function boxMask(board: Board, matchSize: number): Mask {
  const matched: Mask = new Array<boolean>(board.tiles.length).fill(false);
  const filledBoxes = boxShapes(matchSize)
    .flatMap((shape) => boxPlacements(board, shape))
    .filter((cells) => isFilledBox(board, cells));
  for (const cell of filledBoxes.flat()) matched[cell.y * board.width + cell.x] = true;
  return matched;
}

function cellsOf(mask: Mask, width: number): GridPoint[] {
  const cells: GridPoint[] = [];
  mask.forEach((isSet, i) => {
    if (isSet) cells.push({ x: i % width, y: Math.floor(i / width) });
  });
  return cells;
}

function matchMasks(board: Board, rules: MatchRules): { lines: Mask; boxes: Mask } {
  const lines = lineMask(board, rules.matchSize);
  const boxes = rules.boxMatches ? boxMask(board, rules.matchSize) : lines.map(() => false);
  return { lines, boxes };
}

/** Every cell in a line of at least the match size, or in a matching box, row by row. */
export function findMatchedCells(board: Board, rules: MatchRules): GridPoint[] {
  const { lines, boxes } = matchMasks(board, rules);
  return cellsOf(
    lines.map((isLine, i) => isLine || boxes[i]),
    board.width,
  );
}

/** Steps from a cell to the nearest box cell, diagonals counting as one. */
function ringFrom(cell: GridPoint, boxCellList: readonly GridPoint[]): number {
  return Math.min(
    ...boxCellList.map((box) => Math.max(Math.abs(box.x - cell.x), Math.abs(box.y - cell.y))),
  );
}

/** Matched cells plus, with exploding boxes, every other tile within the blast radius of a box. */
export function findClearing(board: Board, rules: MatchRules): Clearing {
  const { lines, boxes } = matchMasks(board, rules);
  const matched = lines.map((isLine, i) => isLine || boxes[i]);
  const boxCellList = cellsOf(boxes, board.width);
  if (!rules.explodingBoxes || boxCellList.length === 0) {
    return { cells: cellsOf(matched, board.width), exploded: [] };
  }
  const exploded: Explosion[] = [];
  const cleared = [...matched];
  cellsOf(
    matched.map((isMatched) => !isMatched),
    board.width,
  ).forEach((cell) => {
    const ring = ringFrom(cell, boxCellList);
    if (ring > rules.blastRadius || board.tiles[cell.y * board.width + cell.x] === null) return;
    exploded.push({ cell, ring });
    cleared[cell.y * board.width + cell.x] = true;
  });
  return { cells: cellsOf(cleared, board.width), exploded };
}

export function isSwapMatching(
  board: Board,
  swap: { a: GridPoint; b: GridPoint },
  rules: MatchRules,
): boolean {
  const tiles = swappedTiles(board, swap.a, swap.b);
  return findMatchedCells({ ...board, tiles }, rules).length > 0;
}

/** True when some swap of neighbouring tiles lines up a match. */
export function hasMatchingSwap(board: Board, rules: MatchRules): boolean {
  for (let y = 0; y < board.height; y++) {
    for (let x = 0; x < board.width; x++) {
      const a = { x, y };
      if (x + 1 < board.width && isSwapMatching(board, { a, b: { x: x + 1, y } }, rules)) {
        return true;
      }
      if (y + 1 < board.height && isSwapMatching(board, { a, b: { x, y: y + 1 } }, rules)) {
        return true;
      }
    }
  }
  return false;
}
