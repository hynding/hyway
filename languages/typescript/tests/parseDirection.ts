import type { Direction } from "@/core/math/geometry/Direction";

const DIRECTIONS: readonly Direction[] = ["up", "down", "left", "right"];

/** Reads a canonical direction word. */
export const parseDirection = (word: string): Direction => {
  const direction = DIRECTIONS.find((candidate) => candidate === word);
  if (direction === undefined) throw new TypeError(`unknown direction "${word}"`);
  return direction;
};
