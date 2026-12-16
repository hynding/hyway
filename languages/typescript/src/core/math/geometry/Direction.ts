export type Direction = "up" | "down" | "left" | "right";

export const DIRECTION_OPPOSITES: Record<Direction, Direction> = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};

/** Per-step offsets; y grows downward. */
export const DIRECTION_DELTAS: Record<Direction, { x: number; y: number }> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export const getOppositeDirection = (direction: Direction): Direction =>
  DIRECTION_OPPOSITES[direction];
