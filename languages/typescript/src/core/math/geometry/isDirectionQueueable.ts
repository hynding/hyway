import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getOppositeDirection, type Direction } from "./Direction.js";

/**
 * Whether `next` may be buffered behind the pending turns in `queue`. Repeats and
 * reversals (relative to the last queued direction, or `current` when the queue is
 * empty) are rejected, as is a queue already holding `limit` turns.
 */
export const isDirectionQueueable = (
  queue: readonly Direction[],
  current: Direction,
  next: Direction,
  limit: number,
): boolean => {
  const last = queue.length > 0 ? getRequiredItem(queue, queue.length - 1) : current;
  return next !== last && next !== getOppositeDirection(last) && queue.length < limit;
};
