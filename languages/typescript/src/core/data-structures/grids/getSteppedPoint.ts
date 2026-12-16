import { DIRECTION_DELTAS, type Direction } from "../../math/geometry/Direction.js";

export interface GridPoint {
  x: number;
  y: number;
}

export const getSteppedPoint = (point: GridPoint, direction: Direction): GridPoint => ({
  x: point.x + DIRECTION_DELTAS[direction].x,
  y: point.y + DIRECTION_DELTAS[direction].y,
});
