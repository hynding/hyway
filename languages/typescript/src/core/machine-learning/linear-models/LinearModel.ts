/** A sum of the features, each times its weight, and a bias. */
export interface LinearModel {
  /** A weight per feature. */
  readonly weights: readonly number[];
  readonly bias: number;
}
