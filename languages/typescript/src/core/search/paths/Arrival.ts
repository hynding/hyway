/** How a search came to a node. */
export interface Arrival {
  readonly node: number;
  /** What the way there cost. */
  readonly cost: number;
  /** How many edges the way there has. */
  readonly depth: number;
  /** The arrival it came from; null at the start. */
  readonly previous: Arrival | null;
}
