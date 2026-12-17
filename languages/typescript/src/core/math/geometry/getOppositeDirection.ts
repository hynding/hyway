import type { Direction } from "./Direction.js";
import { DIRECTION_OPPOSITES } from "./DIRECTION_OPPOSITES.js";

/** The direction opposite `direction`. */
export const getOppositeDirection = (direction: Direction): Direction =>
  DIRECTION_OPPOSITES[direction];
