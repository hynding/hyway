/** Something to make as cheap as possible by changing it a little at a time. */
export interface AnnealingProblem<State> {
  /** The state to start from. */
  readonly start: State;
  /** A state close to the given one, picked at random. */
  readonly getNeighbour: (state: State, random: () => number) => State;
  /** What a state costs; lower is better. */
  readonly getCost: (state: State) => number;
}
