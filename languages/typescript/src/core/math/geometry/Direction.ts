export type Direction = 'up' | 'down' | 'left' | 'right'

export const DIRECTION_OPPOSITES: Record<Direction, Direction> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
}

/** Per-step offsets; y grows downward. */
export const DIRECTION_DELTAS: Record<Direction, { x: number, y: number }> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
}

export const getOppositeDirection = (direction: Direction): Direction => DIRECTION_OPPOSITES[direction]

/**
 * Buffers a turn behind pending ones. Repeats and reversals (relative to the last
 * buffered direction, or `current` when empty) are rejected, as is a full queue.
 * Returns the same array when nothing was queued.
 */
export const getDirectionQueueArray = (
  queue: readonly Direction[],
  current: Direction,
  next: Direction,
  limit: number,
): readonly Direction[] => {
  const last = queue.length ? queue[queue.length - 1] : current
  if (next === last || next === DIRECTION_OPPOSITES[last] || queue.length >= limit) {
    return queue
  }
  return [...queue, next]
}
