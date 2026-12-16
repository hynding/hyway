import type { GridPoint } from "hyway/core";
import { SIDES } from "./constants.ts";
import type { Lane, Options, Side } from "./types.ts";

type BoardShape = Pick<Required<Options>, "width" | "height" | "sides">;

function distanceToSide(point: GridPoint, side: Side, shape: BoardShape): number {
  switch (side) {
    case "top":
      return point.y;
    case "bottom":
      return shape.height - 1 - point.y;
    case "left":
      return point.x;
    case "right":
      return shape.width - 1 - point.x;
  }
}

/** The configured side nearest to a cell; ties go to the first in `SIDES` order. */
export function cellSide(point: GridPoint, shape: BoardShape): Side {
  let nearest: Side | null = null;
  for (const side of SIDES) {
    if (!shape.sides.includes(side)) continue;
    if (
      nearest === null ||
      distanceToSide(point, side, shape) < distanceToSide(point, nearest, shape)
    ) {
      nearest = side;
    }
  }
  if (nearest === null) throw new RangeError("sides must name at least one side");
  return nearest;
}

/** The cell `index` steps in from a side's edge along a line; negative indices are outside the board. */
export function lanePoint(
  lane: Pick<Lane, "side" | "line">,
  index: number,
  shape: Pick<BoardShape, "width" | "height">,
): GridPoint {
  const { side, line } = lane;
  switch (side) {
    case "top":
      return { x: line, y: index };
    case "bottom":
      return { x: line, y: shape.height - 1 - index };
    case "left":
      return { x: index, y: line };
    case "right":
      return { x: shape.width - 1 - index, y: line };
  }
}

function isVertical(side: Side): boolean {
  return side === "top" || side === "bottom";
}

/** The cells of one lane that its side refills, nearest the side first. */
function laneCells(lane: Omit<Lane, "cells">, shape: BoardShape): GridPoint[] {
  const depth = isVertical(lane.side) ? shape.height : shape.width;
  const cells: GridPoint[] = [];
  for (let index = 0; index < depth; index++) {
    const point = lanePoint(lane, index, shape);
    if (cellSide(point, shape) === lane.side) cells.push(point);
  }
  return cells;
}

/** Every non-empty lane, by side in `SIDES` order, then by line. */
export function boardLanes(shape: BoardShape): Lane[] {
  const result: Lane[] = [];
  for (const side of SIDES) {
    if (!shape.sides.includes(side)) continue;
    const lineCount = isVertical(side) ? shape.width : shape.height;
    for (let line = 0; line < lineCount; line++) {
      const cells = laneCells({ side, line }, shape);
      if (cells.length > 0) result.push({ side, line, cells });
    }
  }
  return result;
}
