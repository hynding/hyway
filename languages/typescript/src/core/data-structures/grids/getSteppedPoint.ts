import { DIRECTION_DELTAS } from "../../math/geometry/DIRECTION_DELTAS.js";
import type { Direction } from "../../math/geometry/Direction.js";
import type { GridPoint } from "./GridPoint.js";

/** The point one step from `point` in `direction`. */
export const getSteppedPoint = (point: GridPoint, direction: Direction): GridPoint => ({
  x: point.x + DIRECTION_DELTAS[direction].x,
  y: point.y + DIRECTION_DELTAS[direction].y,
});
