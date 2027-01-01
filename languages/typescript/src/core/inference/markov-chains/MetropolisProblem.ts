/** What to draw from: states, each as likely as its weight beside that of the others. */
export interface MetropolisProblem<State> {
  readonly start: State;
  /** The logarithm of a state's weight; -Infinity for one that cannot be. */
  readonly getLogWeight: (state: State) => number;
  /** A state near another, as likely from it as the other is from this one. */
  readonly getCandidate: (state: State, random: () => number) => State;
}
