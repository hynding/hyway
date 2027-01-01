/** How well states of a few variables go together. */
export interface Factor {
  /** The variables, each by its place in the graph. */
  readonly variables: readonly number[];
  /**
   * A weight of at least 0 for each combination of their states: the last variable changes from one
   * to the next, as the digits of a number do.
   */
  readonly weights: readonly number[];
}
