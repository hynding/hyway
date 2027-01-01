import type { WeightedEdge } from "./WeightedEdge.js";

/**
 * A graph of numbered nodes to search for a way from its start to a goal. Its edges are asked for
 * as the search comes to a node, so a puzzle whose places can be numbered never has to be built.
 */
export interface SearchGraph {
  /** Nodes, numbered from 0. */
  readonly nodeCount: number;
  /** The node the search starts from. */
  readonly start: number;
  /** The edges that leave a node. Of two equally good ones, a search follows the first. */
  readonly getEdges: (node: number) => readonly WeightedEdge[];
  /** Whether a node ends the search. */
  readonly isGoal: (node: number) => boolean;
}
