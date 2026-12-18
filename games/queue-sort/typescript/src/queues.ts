import { getRequiredItem } from "hyway/core";
import type { Item, Pour, Poured, Queue } from "./types.ts";

/** The items of one kind on top of a queue. */
export interface Run {
  item: Item;
  count: number;
}

/** The run of equal items at the top of a queue, or null when it is empty. */
export function topRun(queue: Queue): Run | null {
  const item = queue[queue.length - 1];
  if (item === undefined) return null;
  let count = 1;
  while (count < queue.length && queue[queue.length - 1 - count] === item) count++;
  return { item, count };
}

/** True when the queue is full of one kind. */
export function isComplete(queue: Queue, queueSize: number): boolean {
  return queue.length === queueSize && queue.every((item) => item === queue[0]);
}

/** True when every queue is empty or complete. */
export function isSorted(queues: readonly Queue[], queueSize: number): boolean {
  return queues.every((queue) => queue.length === 0 || isComplete(queue, queueSize));
}

function isQueue(queues: readonly Queue[], index: number): boolean {
  return Number.isInteger(index) && index >= 0 && index < queues.length;
}

/** The top run a queue can pour, or null when there is no such queue, or it is empty or complete. */
export function selectableRun(
  queues: readonly Queue[],
  queueSize: number,
  index: number,
): Run | null {
  if (!isQueue(queues, index)) return null;
  const queue = getRequiredItem(queues, index);
  return isComplete(queue, queueSize) ? null : topRun(queue);
}

/**
 * The run a pour would move, or null when the pour is not allowed: the source must hold items and
 * not be complete, and its whole top run must fit onto an empty queue or one with the same top.
 */
export function pourableRun(queues: readonly Queue[], queueSize: number, pour: Pour): Run | null {
  const run = selectableRun(queues, queueSize, pour.from);
  if (run === null || pour.from === pour.to || !isQueue(queues, pour.to)) return null;
  const destination = getRequiredItem(queues, pour.to);
  if (destination.length + run.count > queueSize) return null;
  const top = destination[destination.length - 1];
  return top === undefined || top === run.item ? run : null;
}

/** The queues after `count` items move from the top of one queue onto another. */
export function movedQueues(queues: readonly Queue[], poured: Poured): Queue[] {
  return queues.map((queue, index) => {
    if (index === poured.from) return queue.slice(0, queue.length - poured.count);
    if (index === poured.to) return [...queue, ...Array<Item>(poured.count).fill(poured.item)];
    return queue;
  });
}

/** Every allowed pour and what it would move, by source then destination. */
export function allowedPours(queues: readonly Queue[], queueSize: number): Poured[] {
  return queues.flatMap((_, from) =>
    queues.flatMap((_target, to) => {
      const run = pourableRun(queues, queueSize, { from, to });
      return run === null ? [] : [{ from, to, ...run }];
    }),
  );
}
