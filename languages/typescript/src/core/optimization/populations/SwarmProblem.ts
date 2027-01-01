/** Something to make as cheap as possible within bounds, known only by what a point costs. */
export interface SwarmProblem {
  /** The least each coordinate may be. */
  readonly lows: readonly number[];
  /** The most each coordinate may be. */
  readonly highs: readonly number[];
  /** What a point costs; lower is better. */
  readonly getCost: (point: readonly number[]) => number;
}
