import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import type { Direction } from "./Direction.js";
import { getOppositeDirection } from "./getOppositeDirection.js";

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
  // eslint-disable-next-line @typescript-eslint/max-params -- shares its signature with is_direction_queueable in hyway-core; an options object is a breaking change in both languages
): boolean => {
  const last = queue.length > 0 ? getRequiredItem(queue, queue.length - 1) : current;
  return next !== last && next !== getOppositeDirection(last) && queue.length < limit;
};
