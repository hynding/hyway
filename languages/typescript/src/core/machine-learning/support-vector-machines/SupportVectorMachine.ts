/** The samples next to the border between two labels, which hold it in place. */
export interface SupportVectorMachine<Label> {
  /** The label of a score of 0 or more, then that of a score below 0. */
  readonly labels: readonly [Label, Label];
  /** Above 0 for a sample of the first label, below 0 for one of the second. */
  readonly vectors: readonly { readonly sample: readonly number[]; readonly weight: number }[];
  readonly bias: number;
  /** How alike two samples are. */
  readonly getKernel: (sample: readonly number[], otherSample: readonly number[]) => number;
}
