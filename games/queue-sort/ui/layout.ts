import type { GameEvent } from "./engine.ts";

/** Queues per row before the board wraps onto a second row. */
const MAX_QUEUES_PER_ROW = 8;

/** Rows and columns that spread the queues as evenly as possible. */
export interface QueueGrid {
  columns: number;
  rows: number;
}

export function queueGrid(queueCount: number): QueueGrid {
  const rows = Math.max(1, Math.ceil(queueCount / MAX_QUEUES_PER_ROW));
  return { columns: Math.ceil(queueCount / rows), rows };
}

/** Items of one kind on top of a queue: the run that lifts when the queue is selected. */
export function topRunLength(queue: readonly number[]): number {
  const top = queue[queue.length - 1];
  let count = 0;
  while (count < queue.length && queue[queue.length - 1 - count] === top) count++;
  return count;
}

/** What the last action did to each queue, for effects. */
export interface QueueEffects {
  /** How many items just landed on top of each queue. */
  landed: Map<number, number>;
  filled: Set<number>;
  rejected: Set<number>;
}

export function queueEffects(events: readonly GameEvent[]): QueueEffects {
  const effects: QueueEffects = { landed: new Map(), filled: new Set(), rejected: new Set() };
  for (const event of events) {
    if (event.type === "pour") effects.landed.set(event.to, event.count);
    if (event.type === "undo") effects.landed.set(event.from, event.count);
    if (event.type === "fill") effects.filled.add(event.queue);
    if (event.type === "reject") effects.rejected.add(event.to);
  }
  return effects;
}
