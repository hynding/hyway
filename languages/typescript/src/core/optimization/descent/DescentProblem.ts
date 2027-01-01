/** Something to make as low as it goes, known by its slope. */
export interface DescentProblem {
  /** The point to go down from. */
  readonly start: readonly number[];
  /** The slope at a point along each of its coordinates. */
  readonly getGradient: (point: readonly number[]) => readonly number[];
}
