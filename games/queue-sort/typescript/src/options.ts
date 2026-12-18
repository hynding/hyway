import {
  MAX_EMPTY_QUEUES,
  MAX_KINDS,
  MAX_QUEUE_SIZE,
  MIN_EMPTY_QUEUES,
  MIN_KINDS,
  MIN_QUEUE_SIZE,
} from "./constants.ts";
import type { Options } from "./types.ts";

export const DEFAULT_OPTIONS: Required<Options> = {
  queueSize: 4,
  kinds: 6,
  emptyQueues: 2,
};

function isBetween(value: number, min: number, max: number): boolean {
  return Number.isInteger(value) && value >= min && value <= max;
}

/** Fills in defaults and rejects options the game can't run with, in the same order as Rust. */
export function resolveOptions(options: Options): Required<Options> {
  const resolved = { ...DEFAULT_OPTIONS, ...options };
  if (!isBetween(resolved.queueSize, MIN_QUEUE_SIZE, MAX_QUEUE_SIZE)) {
    throw new RangeError(`queue size must be between ${MIN_QUEUE_SIZE} and ${MAX_QUEUE_SIZE}`);
  }
  if (!isBetween(resolved.kinds, MIN_KINDS, MAX_KINDS)) {
    throw new RangeError(`kinds must be between ${MIN_KINDS} and ${MAX_KINDS}`);
  }
  if (!isBetween(resolved.emptyQueues, MIN_EMPTY_QUEUES, MAX_EMPTY_QUEUES)) {
    throw new RangeError(
      `empty queues must be between ${MIN_EMPTY_QUEUES} and ${MAX_EMPTY_QUEUES}`,
    );
  }
  return resolved;
}
