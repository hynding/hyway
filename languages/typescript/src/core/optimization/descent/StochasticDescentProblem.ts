/** Something to make low on average over many samples, known by its slope for each of them. */
export interface StochasticDescentProblem {
  /** The point to go down from. */
  readonly start: readonly number[];
  readonly sampleCount: number;
  /** The slope at a point for one sample, numbered from 0. */
  readonly getSampleGradient: (point: readonly number[], sample: number) => readonly number[];
}
