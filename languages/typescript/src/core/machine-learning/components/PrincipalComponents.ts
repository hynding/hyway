/** The directions in which samples differ most. */
export interface PrincipalComponents {
  /** The mean of each feature: the middle of the samples. */
  readonly means: readonly number[];
  /** Directions at right angles to one another, each of length 1, the one with most variance first. */
  readonly components: readonly (readonly number[])[];
  /** How much the samples vary along each component. */
  readonly variances: readonly number[];
}
