import { getRequiredItem } from "hyway/core";
import { lanePoint } from "../typescript/src/lanes.ts";
import type { GridPoint, Side, Snapshot } from "./engine.ts";

/** Cells of space around the board, where each side's next tiles wait. */
export const MARGIN_CELLS = 1;

/** A point in view units: one unit is one cell, and the view includes the margin. */
export interface ViewPoint {
  x: number;
  y: number;
}

export interface ViewSize {
  columns: number;
  rows: number;
}

export function viewSize(width: number, height: number): ViewSize {
  return { columns: width + 2 * MARGIN_CELLS, rows: height + 2 * MARGIN_CELLS };
}

/** Half a cell, in view units: the distance from a cell's centre to its edges. */
export const HALF_CELL = 0.5;

/** The top-left corner of a cell (which may be outside the board) in view units. */
export function cellCorner(point: ViewPoint): ViewPoint {
  return { x: point.x + MARGIN_CELLS, y: point.y + MARGIN_CELLS };
}

/** The centre of a cell (which may be outside the board) in view units. */
export function cellCentre(point: ViewPoint): ViewPoint {
  const corner = cellCorner(point);
  return { x: corner.x + HALF_CELL, y: corner.y + HALF_CELL };
}

/** The cell under a point in view units; it may be outside the board. */
export function cellAt(view: ViewPoint): GridPoint {
  return { x: Math.floor(view.x - MARGIN_CELLS), y: Math.floor(view.y - MARGIN_CELLS) };
}

const OUTWARD: Record<Side, GridPoint> = {
  top: { x: 0, y: -1 },
  bottom: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

/** The unit step from a cell toward its side's edge. */
export function outward(side: Side): GridPoint {
  return OUTWARD[side];
}

/** Where a lane's next tile waits: the cell just outside the board, beyond the lane's edge. */
export function incomingCell(
  side: Side,
  line: number,
  size: { width: number; height: number },
): GridPoint {
  return lanePoint({ side, line }, -1, size);
}

/** How far a cell is from its side's edge (0 at the edge). */
export function depthFromEdge(
  point: GridPoint,
  side: Side,
  size: { width: number; height: number },
): number {
  switch (side) {
    case "top":
      return point.y;
    case "bottom":
      return size.height - 1 - point.y;
    case "left":
      return point.x;
    case "right":
      return size.width - 1 - point.x;
  }
}

export function isSamePoint(a: GridPoint, b: GridPoint): boolean {
  return a.x === b.x && a.y === b.y;
}

/** The side that refills a cell. */
export function sideOf(snapshot: Snapshot, point: GridPoint): Side {
  return getRequiredItem(snapshot.cellSides, point.y * snapshot.width + point.x);
}

/** The column or row of a cell's lane. */
export function laneLine(point: GridPoint, side: Side): number {
  return side === "top" || side === "bottom" ? point.x : point.y;
}
