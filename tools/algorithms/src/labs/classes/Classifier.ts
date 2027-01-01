/** What a method has learnt, to ask for the label of a sample. */
export interface Classifier {
  readonly getLabel: (sample: readonly number[]) => number;
  /** Samples it goes by, each with its label; left out by what goes by none alone. */
  readonly kept?: readonly { readonly sample: readonly number[]; readonly label: number }[];
  /** What it learnt, in words; left out where there is nothing to tell. */
  readonly findings?: readonly (readonly [name: string, value: string])[];
}
