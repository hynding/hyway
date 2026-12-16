import type { Direction } from "./Direction.js";

/** Each direction's opposite. */
export const DIRECTION_OPPOSITES: Readonly<Record<Direction, Direction>> = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};
