import { getRequiredItem } from "hyway/core";
import { MAX_SOLVER_STATES } from "./constants.ts";
import { allowedPours, isSorted, movedQueues } from "./queues.ts";
import type { Pour, Poured, Queue } from "./types.ts";

/** Queues in any order are the same arrangement, so the key sorts them. */
function arrangementKey(queues: readonly Queue[]): string {
  return queues
    .map((queue) => queue.join(","))
    .sort()
    .join("|");
}

/** Pours worth trying: never a whole one-kind queue into an empty one, and only into the first empty queue. */
function isUsefulPour(queues: readonly Queue[], pour: Poured, firstEmpty: number): boolean {
  if (getRequiredItem(queues, pour.to).length > 0) return true;
  return pour.to === firstEmpty && pour.count < getRequiredItem(queues, pour.from).length;
}

/** Useful pours, onto matching items first and then into the empty queue. */
function candidatePours(queues: readonly Queue[], queueSize: number): Poured[] {
  const firstEmpty = queues.findIndex((queue) => queue.length === 0);
  const useful = allowedPours(queues, queueSize).filter((pour) =>
    isUsefulPour(queues, pour, firstEmpty),
  );
  const isOntoItems = (pour: Poured) => getRequiredItem(queues, pour.to).length > 0;
  return [...useful.filter(isOntoItems), ...useful.filter((pour) => !isOntoItems(pour))];
}

/**
 * A list of pours that sorts the queues, found depth first, or null when there is none or the
 * search looks at more than `MAX_SOLVER_STATES` arrangements. Not always the shortest.
 */
export function findSolution(queues: readonly Queue[], queueSize: number): Pour[] | null {
  const visited = new Set<string>();
  const search = (current: readonly Queue[], path: readonly Pour[]): Pour[] | null => {
    if (isSorted(current, queueSize)) return [...path];
    const key = arrangementKey(current);
    if (visited.has(key) || visited.size >= MAX_SOLVER_STATES) return null;
    visited.add(key);
    for (const pour of candidatePours(current, queueSize)) {
      const found = search(movedQueues(current, pour), [...path, { from: pour.from, to: pour.to }]);
      if (found !== null) return found;
    }
    return null;
  };
  return search(queues, []);
}
