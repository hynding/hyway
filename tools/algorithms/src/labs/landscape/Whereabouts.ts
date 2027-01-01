/** Where a method is after some of its rounds. */
export interface Whereabouts {
  /** The point it would answer with. */
  readonly best: readonly number[];
  /** All the points it has at once; none for a method that has only one. */
  readonly others: readonly (readonly number[])[];
}
