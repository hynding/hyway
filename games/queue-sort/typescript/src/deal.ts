import { getShuffledArray } from "hyway/core";
import { MAX_DEAL_ATTEMPTS } from "./constants.ts";
import { isComplete } from "./queues.ts";
import { findSolution } from "./solver.ts";
import type { Item, Options, Queue, Rng } from "./types.ts";

/** Every item shuffled into full queues, one per kind, then the empty queues. */
function dealtQueues(options: Required<Options>, random: Rng): Queue[] {
  const { queueSize, kinds, emptyQueues } = options;
  const items = Array.from({ length: kinds * queueSize }, (_, index): Item =>
    Math.floor(index / queueSize),
  );
  const shuffled = getShuffledArray(items, random);
  const full = Array.from({ length: kinds }, (_, queue) =>
    shuffled.slice(queue * queueSize, (queue + 1) * queueSize),
  );
  return [...full, ...Array.from({ length: emptyQueues }, (): Queue => [])];
}

function isPlayable(queues: readonly Queue[], queueSize: number): boolean {
  return (
    !queues.some((queue) => isComplete(queue, queueSize)) &&
    findSolution(queues, queueSize) !== null
  );
}

/**
 * Deals until no queue starts complete and the solver can sort the queues. After
 * `MAX_DEAL_ATTEMPTS` deals (only likely with one empty queue and many kinds), the last deal stands.
 */
export function deal(options: Required<Options>, random: Rng): Queue[] {
  for (let attempt = 1; attempt < MAX_DEAL_ATTEMPTS; attempt++) {
    const queues = dealtQueues(options, random);
    if (isPlayable(queues, options.queueSize)) return queues;
  }
  return dealtQueues(options, random);
}
