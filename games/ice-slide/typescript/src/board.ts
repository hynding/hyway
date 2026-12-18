import { getSteppedPoint, isPointInGrid } from "hyway/core";
import type { Direction, GridPoint, Level } from "./types.ts";

/** The row-major index of a cell, `y * width + x`. */
export function cellIndex(point: GridPoint, width: number): number {
  return point.y * width + point.x;
}

/** The cell at a row-major index. */
export function cellAt(index: number, width: number): GridPoint {
  return { x: index % width, y: Math.floor(index / width) };
}

export function isSameCell(a: GridPoint, b: GridPoint): boolean {
  return a.x === b.x && a.y === b.y;
}

function isIce(level: Level, point: GridPoint): boolean {
  return (
    isPointInGrid(point, level.width, level.height) &&
    !level.rocks.some((rock) => isSameCell(rock, point))
  );
}

/**
 * The cells a piece passes on a slide from `from`, ending where it stops: before a rock or at the
 * edge. Gems never stop it. Empty when the first cell is already blocked.
 */
export function slidePath(level: Level, from: GridPoint, direction: Direction): GridPoint[] {
  const path: GridPoint[] = [];
  let next = getSteppedPoint(from, direction);
  while (isIce(level, next)) {
    path.push(next);
    next = getSteppedPoint(next, direction);
  }
  return path;
}
