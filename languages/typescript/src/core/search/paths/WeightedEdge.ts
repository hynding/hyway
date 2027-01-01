/** A way from one node of a graph to another, and what taking it costs. */
export interface WeightedEdge {
  /** The node it leads to. */
  readonly node: number;
  /** At least 0. */
  readonly cost: number;
}
