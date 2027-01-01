/** A way through a graph, from the start to a goal. */
export interface FoundPath {
  /** The nodes on the way, the start and the goal included. */
  readonly nodes: readonly number[];
  /** What all its edges cost together. */
  readonly cost: number;
}
