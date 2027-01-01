/** A state an optimization came to, and what it costs. */
export interface RatedState<State> {
  readonly state: State;
  /** Lower is better. */
  readonly cost: number;
}
