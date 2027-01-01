import { assertWholeNumber } from "../../assertions/assertWholeNumber.js";
import { requireNode } from "../../data-structures/graphs/requireNode.js";
import type { Arrival } from "./Arrival.js";
import { getCheckedEdges } from "./getCheckedEdges.js";
import { getFoundPath } from "./getFoundPath.js";
import type { SearchGraph } from "./SearchGraph.js";
import type { SearchResult } from "./SearchResult.js";

/** One depth-first round: what it may look at, and what it has looked at so far. */
interface Round {
  readonly graph: SearchGraph;
  readonly getEstimate: (node: number) => number;
  readonly maxVisits: number;
  /** The most a path may cost, by estimate. */
  readonly bound: number;
  /** The least that a path past the bound would cost, for the next round. */
  nextBound: number;
  readonly visited: number[];
  /** The nodes on the way to the one being looked at. */
  readonly way: Set<number>;
}

/** The arrival at a goal below `place`, or null when the round finds none there. */
const getGoalArrival = (round: Round, place: Arrival): Arrival | null => {
  const total = place.cost + round.getEstimate(place.node);
  if (total > round.bound) {
    round.nextBound = Math.min(round.nextBound, total);
    return null;
  }
  if (round.visited.length >= round.maxVisits) return null;
  round.visited.push(place.node);
  if (round.graph.isGoal(place.node)) return place;
  round.way.add(place.node);
  for (const { node, cost } of getCheckedEdges(round.graph, place.node)) {
    if (round.way.has(node)) continue;
    const next = { node, cost: place.cost + cost, depth: place.depth + 1, previous: place };
    const goal = getGoalArrival(round, next);
    if (goal !== null) return goal;
  }
  round.way.delete(place.node);
  return null;
};

/**
 * Iterative deepening A* (IDA*): depth-first rounds, each allowed the least cost the last one fell
 * short by. It finds what A* does and remembers only the way it is on, but looks at nodes again and
 * again, so it suits puzzles with few ways to one place. Gives up after `maxVisits` looks in all.
 */
export const getIterativeDeepeningSearch = (
  graph: SearchGraph,
  getEstimate: (node: number) => number,
  maxVisits: number,
): SearchResult => {
  assertWholeNumber(maxVisits, 1, "max visits");
  const start = {
    node: requireNode(graph.start, graph.nodeCount),
    cost: 0,
    depth: 0,
    previous: null,
  };
  const visited: number[] = [];
  let bound = getEstimate(graph.start);
  while (bound < Infinity && visited.length < maxVisits) {
    const search = { graph, getEstimate, maxVisits, visited };
    const round: Round = { ...search, bound, nextBound: Infinity, way: new Set() };
    const goal = getGoalArrival(round, start);
    if (goal !== null) return { path: getFoundPath(goal), visited };
    bound = round.nextBound;
  }
  return { path: null, visited };
};
