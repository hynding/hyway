import type { Direction } from "./Direction.js";
import { isDirectionQueueable } from "./isDirectionQueueable.js";

/**
 * @deprecated Use `isDirectionQueueable` and append `next` yourself.
 * Removed in the next major version.
 */
export const getDirectionQueueArray = (
  queue: readonly Direction[],
  current: Direction,
  next: Direction,
  limit: number,
): readonly Direction[] =>
  isDirectionQueueable(queue, current, next, limit) ? [...queue, next] : queue;
