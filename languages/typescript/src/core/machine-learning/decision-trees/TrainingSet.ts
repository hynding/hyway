/** Samples to learn from (each a list of feature values) and the label of each sample, in the same order. */
export interface TrainingSet<Label> {
  readonly samples: readonly (readonly number[])[];
  readonly labels: readonly Label[];
}
