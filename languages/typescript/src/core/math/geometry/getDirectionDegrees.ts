import type { Direction } from "./Direction.js";

const DEGREES: Readonly<Record<Direction, number>> = { right: 0, down: 90, left: 180, up: 270 };

/** The degrees clockwise from right to `direction`: how far a picture that faces right is turned. */
export const getDirectionDegrees = (direction: Direction): number => DEGREES[direction];
