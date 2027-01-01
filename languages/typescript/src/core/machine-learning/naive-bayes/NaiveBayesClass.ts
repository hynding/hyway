/** What naive Bayes knows of the samples of one label. */
export interface NaiveBayesClass<Label> {
  readonly label: Label;
  /** The label's share of the training set. */
  readonly share: number;
  /** The mean of each feature. */
  readonly means: readonly number[];
  /** The variance of each feature, above 0. */
  readonly variances: readonly number[];
}
