import { getRequiredItem } from "../arrays/getRequiredItem.js";
import type { StepGraph } from "./StepGraph.js";

const UNREACHED = -1;

/** What a breadth-first search knows of each node: where it was reached from, and by which step. */
interface Search {
  previous: Int32Array;
  steps: Int32Array;
}

const requireNode = (node: number, nodeCount: number): number => {
  if (!Number.isInteger(node) || node < 0 || node >= nodeCount) {
    throw new RangeError(`node ${node} is outside a graph of ${nodeCount} nodes`);
  }
  return node;
};

const getTracedSteps = (search: Search, end: number): number[] => {
  const traced: number[] = [];
  let node = end;
  let previous = getRequiredItem(search.previous, node);
  while (previous !== node) {
    traced.push(getRequiredItem(search.steps, node));
    node = previous;
    previous = getRequiredItem(search.previous, node);
  }
  return traced.reverse();
};

/**
 * The fewest steps from the graph's start to a goal, or null when none can be reached; empty when
 * the start is a goal. `getNextNode` says where a step leads, and gives the node itself for a step
 * that leads nowhere. Of two equally short ways, the one with the lower step first wins.
 */
export const getShortestSteps = (
  { nodeCount, stepCount, start }: StepGraph,
  getNextNode: (node: number, step: number) => number,
  isGoal: (node: number) => boolean,
): number[] | null => {
  requireNode(start, nodeCount);
  if (isGoal(start)) return [];
  const search: Search = {
    previous: new Int32Array(nodeCount).fill(UNREACHED),
    steps: new Int32Array(nodeCount),
  };
  search.previous[start] = start;
  const queue = [start];
  for (const node of queue) {
    for (let step = 0; step < stepCount; step++) {
      const next = requireNode(getNextNode(node, step), nodeCount);
      if (search.previous[next] !== UNREACHED) continue;
      search.previous[next] = node;
      search.steps[next] = step;
      if (isGoal(next)) return getTracedSteps(search, next);
      queue.push(next);
    }
  }
  return null;
};
